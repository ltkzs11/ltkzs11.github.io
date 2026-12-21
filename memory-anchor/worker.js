// Chinese-CLIP BERT text tower (12 layers, per-row int8 quantization).
'use strict';

let weights = null;
let vocab = null;
const width = 768;
const CONCURRENCY = 4;
const MAX_RETRIES = 2;

function initialize(model, raw) {
  vocab = new Map(Object.entries(model.vocab));
  weights = {};
  for (const [name, [offset, rows, cols]] of Object.entries(model.params)) {
    const scale = new Float32Array(raw.buffer, offset, rows);
    weights[name] = cols
      ? { scale, rows, cols, data: new Int8Array(raw.buffer, offset + 4 * rows, rows * cols) }
      : scale;
  }
}

async function openModelCache(modelUrl) {
  if (typeof caches === 'undefined') return null;
  try {
    const match = modelUrl.match(/model-[a-z0-9]+/i);
    const cacheName = 'memory-anchor-' + (match ? match[0] : 'model-v1');
    return await caches.open(cacheName);
  } catch {
    return null;
  }
}

async function fetchShardBuffer(shardUrl, expectedLength, cache) {
  let fromCache = false;
  let lastError = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      let response = null;
      if (cache && attempt === 0) {
        try {
          response = await cache.match(shardUrl);
          if (response) fromCache = true;
        } catch {
          response = null;
        }
      }

      if (!response) {
        fromCache = false;
        const fetched = await fetch(shardUrl, { cache: 'force-cache' });
        if (!fetched.ok || !fetched.body) {
          throw new Error('模型分片下载失败（HTTP ' + fetched.status + '）');
        }
        if (cache) {
          try {
            await cache.put(shardUrl, fetched.clone());
          } catch {
            // Ignore quota / private-mode cache write errors.
          }
        }
        response = fetched;
      }

      const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
      const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
      if (bytes.length !== expectedLength) {
        if (fromCache && cache) {
          try { await cache.delete(shardUrl); } catch {}
        }
        throw new Error('模型分片长度校验失败');
      }
      return { bytes, fromCache };
    } catch (error) {
      lastError = error;
      if (fromCache && cache) {
        try { await cache.delete(shardUrl); } catch {}
      }
      if (attempt < MAX_RETRIES) {
        await new Promise(resolve => setTimeout(resolve, 400 * (attempt + 1)));
      }
    }
  }
  throw lastError || new Error('模型分片下载失败');
}

async function fetchModel(url) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('当前浏览器不支持 DecompressionStream，请升级至新版 Chrome、Edge、Firefox 或 Safari');
  }

  const cache = await openModelCache(url);
  let metaResponse = null;
  if (cache) {
    try { metaResponse = await cache.match(url); } catch {}
  }
  if (!metaResponse) {
    const fetched = await fetch(url, { cache: 'force-cache' });
    if (!fetched.ok) throw new Error('无法读取模型目录（HTTP ' + fetched.status + '）');
    if (cache) {
      try { await cache.put(url, fetched.clone()); } catch {}
    }
    metaResponse = fetched;
  }

  const model = await metaResponse.json();
  const raw = new Uint8Array(model.bytes);
  const parts = model.parts;
  const total = parts.length;
  let nextIndex = 0;
  let done = 0;
  let cachedCount = 0;

  async function worker() {
    while (nextIndex < total) {
      const idx = nextIndex++;
      const part = parts[idx];
      const shardUrl = new URL(part.path, url).href;
      const { bytes, fromCache } = await fetchShardBuffer(shardUrl, part.length, cache);
      raw.set(bytes, part.offset);
      done++;
      if (fromCache) cachedCount++;
      self.postMessage({ progress: [done, total, cachedCount] });
    }
  }

  const workers = Array.from({ length: Math.min(CONCURRENCY, total) }, () => worker());
  await Promise.all(workers);
  initialize(model, raw);
}

function tokenize(text) {
  const tokens = [101];
  const words = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .match(/\p{Script=Han}|[a-z0-9]+|[^\s]/gu) || [];

  for (const word of words) {
    const pieces = [];
    let start = 0;
    while (start < word.length) {
      let stop = word.length;
      while (stop > start) {
        const part = (start ? '##' : '') + word.slice(start, stop);
        if (vocab.has(part)) {
          pieces.push(vocab.get(part));
          break;
        }
        stop--;
      }
      if (start === stop) {
        pieces.splice(0, pieces.length, 100);
        break;
      }
      start = stop;
    }
    tokens.push(...pieces);
    if (tokens.length >= 51) break;
  }
  return [...tokens.slice(0, 51), 102];
}

function linear(batch, name) {
  const { data, scale, rows, cols } = weights[name === 'projection' ? name : name + '.weight'];
  const bias = weights[name + '.bias'];
  const output = batch.map(() => new Float32Array(rows));
  for (let r = 0; r < rows; r++) {
    const offset = r * cols;
    const sc = scale[r];
    const b = bias ? bias[r] : 0;
    for (let t = 0; t < batch.length; t++) {
      const x = batch[t];
      let sum = 0;
      for (let j = 0; j < cols; j += 4) {
        const k = offset + j;
        sum += x[j] * data[k] + x[j + 1] * data[k + 1] + x[j + 2] * data[k + 2] + x[j + 3] * data[k + 3];
      }
      output[t][r] = sum * sc + b;
    }
  }
  return output;
}

function normalize(batch, name, residual) {
  const gain = weights[name + '.weight'];
  const bias = weights[name + '.bias'];
  for (let t = 0; t < batch.length; t++) {
    const x = batch[t];
    let sum = 0;
    let squares = 0;
    if (residual) {
      const res = residual[t];
      for (let j = 0; j < width; j++) {
        const v = x[j] + res[j];
        x[j] = v;
        sum += v;
        squares += v * v;
      }
    } else {
      for (let j = 0; j < width; j++) {
        const v = x[j];
        sum += v;
        squares += v * v;
      }
    }
    const mean = sum / width;
    const invStd = 1 / Math.sqrt(Math.max(0, squares / width - mean * mean) + 1e-12);
    for (let j = 0; j < width; j++) {
      x[j] = (x[j] - mean) * invStd * gain[j] + bias[j];
    }
  }
  return batch;
}

function attention(batch, prefix, onlyFirst = false) {
  const q = linear(onlyFirst ? [batch[0]] : batch, prefix + 'query');
  const k = linear(batch, prefix + 'key');
  const v = linear(batch, prefix + 'value');
  const scores = new Float32Array(batch.length);
  return q.map(query => {
    const result = new Float32Array(width);
    for (let h = 0; h < width; h += 64) {
      let peak = -Infinity;
      for (let t = 0; t < batch.length; t++) {
        const kt = k[t];
        let dot = 0;
        for (let j = h; j < h + 64; j++) dot += query[j] * kt[j];
        const s = dot * 0.125;
        scores[t] = s;
        if (s > peak) peak = s;
      }
      let total = 0;
      for (let t = 0; t < batch.length; t++) {
        const w = Math.exp(scores[t] - peak);
        scores[t] = w;
        total += w;
      }
      const invTotal = 1 / total;
      for (let t = 0; t < batch.length; t++) {
        const probability = scores[t] * invTotal;
        const vt = v[t];
        for (let j = h; j < h + 64; j++) result[j] += probability * vt[j];
      }
    }
    return result;
  });
}

function encode(text) {
  if (!weights || !vocab) throw new Error('模型尚未初始化');
  const inputs = tokenize(text).map((id, position) => {
    const row = new Float32Array(width);
    for (const [kind, index] of [['word', id], ['position', position], ['token_type', 0]]) {
      const matrix = weights['embeddings.' + kind + '_embeddings.weight'];
      const base = index * width;
      const sc = matrix.scale[index];
      for (let j = 0; j < width; j++) row[j] += matrix.data[base + j] * sc;
    }
    return row;
  });

  let hidden = normalize(inputs, 'embeddings.LayerNorm');
  for (let layer = 0; layer < 12; layer++) {
    const prefix = 'encoder.layer.' + layer + '.';
    const isLast = layer === 11;
    const context = attention(hidden, prefix + 'attention.self.', isLast);
    const residual = isLast ? [hidden[0]] : hidden;
    hidden = normalize(linear(context, prefix + 'attention.output.dense'), prefix + 'attention.output.LayerNorm', residual);
    const mid = linear(hidden, prefix + 'intermediate.dense');
    for (const row of mid) {
      for (let j = 0; j < row.length; j++) {
        const x = row[j];
        row[j] = 0.5 * x * (1 + Math.tanh(0.7978845608 * (x + 0.044715 * x * x * x)));
      }
    }
    hidden = normalize(linear(mid, prefix + 'output.dense'), prefix + 'output.LayerNorm', hidden);
  }

  const vector = linear([hidden[0]], 'projection')[0];
  let sumSq = 0;
  for (let i = 0; i < vector.length; i++) sumSq += vector[i] * vector[i];
  const invLen = 1 / (Math.sqrt(sumSq) || 1);
  for (let i = 0; i < vector.length; i++) vector[i] *= invLen;
  return vector;
}

self.onmessage = async ({ data }) => {
  if (data.modelURL) {
    try {
      await fetchModel(data.modelURL);
      self.postMessage({ ready: true });
    } catch (error) {
      self.postMessage({ phase: 'load', error: error.message || '模型加载失败' });
    }
    return;
  }

  try {
    const vector = encode(data.text);
    self.postMessage({ id: data.id, vector }, [vector.buffer]);
  } catch (error) {
    self.postMessage({ phase: 'encode', error: error.message || '文本编码失败', id: data.id });
  }
};
