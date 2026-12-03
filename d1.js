// firebase-admin jaisa chhota client, jo Cloudflare Worker se baat karta hai
const axios = require("axios");
const crypto = require("crypto");

class Timestamp {
  constructor(ms) { this._ts = ms; }
  toMillis() { return this._ts; }
  toDate() { return new Date(this._ts); }
  static now() { return new Timestamp(Date.now()); }
  static fromDate(date) { return new Timestamp(date.getTime()); }
}

const revive = v => {
  if (Array.isArray(v)) return v.map(revive);
  if (!v || typeof v !== "object") return v;
  if ("_ts" in v) return new Timestamp(v._ts);
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, revive(x)]));
};

async function call(body) {
  const { D1_API_URL, D1_API_TOKEN } = process.env;
  if (!D1_API_URL || !D1_API_TOKEN) throw new Error("Missing D1_API_URL or D1_API_TOKEN secret");
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await axios.post(`${D1_API_URL.replace(/\/+$/, "")}/db`, body, {
        headers: { authorization: `Bearer ${D1_API_TOKEN}` },
        timeout: 30000
      });
      return res.data;
    } catch (error) {
      const status = error.response?.status;
      if (attempt >= 3 || (status && status < 500)) {
        throw new Error(`D1 API failed: ${status || ""} ${error.response?.data?.error || error.message}`);
      }
      await new Promise(r => setTimeout(r, attempt * 2000));
    }
  }
}

function docRef(collection, id) {
  const base = { collection, id };
  return {
    ...base,
    async get() {
      const { data } = await call({ type: "get", ...base });
      return { id, exists: data !== null, data: () => data === null ? undefined : revive(data) };
    },
    set: (data, options) => call({ type: "set", ...base, data, merge: !!options?.merge }),
    async update(data) {
      const res = await call({ type: "update", ...base, data });
      if (res.missing) throw new Error(`No document: ${collection}/${id}`);
    },
    async create(data) {
      const res = await call({ type: "create", ...base, data });
      if (res.exists) throw Object.assign(new Error("already exists"), { code: 6 });
    },
    delete: () => call({ type: "delete", ...base })
  };
}

function queryRef(collection, filters = [], max) {
  return {
    where: (field, op, value) => queryRef(collection, [...filters, [field, op, value]], max),
    limit: n => queryRef(collection, filters, n),
    async get() {
      const { docs } = await call({ type: "query", collection, filters, limit: max });
      const list = docs.map(d => ({ id: d.id, ref: docRef(collection, d.id), data: () => revive(d.data) }));
      return { docs: list, empty: list.length === 0, size: list.length, forEach: fn => list.forEach(fn) };
    }
  };
}

const database = {
  collection: name => ({
    ...queryRef(name),
    doc: id => docRef(name, id),
    add: data => docRef(name, crypto.randomUUID()).set(data)
  }),
  batch() {
    const ops = [];
    const push = (type, ref, data) => ops.push({ type, collection: ref.collection, id: ref.id, data });
    return {
      update: (ref, data) => push("update", ref, data),
      delete: ref => push("delete", ref),
      set: (ref, data) => push("set", ref, data),
      // Free plan mein ek request par queries ki limit hoti hai, isliye chhote hisse
      async commit() {
        for (let i = 0; i < ops.length; i += 20) await call({ type: "batch", ops: ops.slice(i, i + 20) });
      }
    };
  }
};

const firestore = () => database;
firestore.Timestamp = Timestamp;
firestore.FieldValue = { serverTimestamp: () => Timestamp.now() };

module.exports = { firestore };
