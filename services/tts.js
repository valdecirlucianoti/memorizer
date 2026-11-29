const crypto = require('node:crypto');

const VOZ = process.env.PIPER_VOICE || 'en_US-lessac-medium';
const MAX_CACHE = 500;
const cache = new Map();
let carregando = null;
let fila = Promise.resolve();

function carregar() {
  if (!carregando) {
    carregando = (async () => {
      // import() dinâmico funciona em projetos CommonJS e ESM
      const { PiperNativeTTS, resolveModelPathFromOptions } = await import('pipertts');
      const modelPath = await resolveModelPathFromOptions({ model: VOZ, modelsDir: './models' });
      return PiperNativeTTS.load({ modelPath });
    })().catch((e) => { carregando = null; throw e; });
  }
  return carregando;
}

async function sintetizar(texto, lengthScale = 1) {
  const chave = crypto.createHash('sha1').update(`${VOZ}|${lengthScale}|${texto}`).digest('hex');
  if (cache.has(chave)) return cache.get(chave);

  // uma síntese por vez, para não travar o servidor
  const tarefa = fila.then(async () => {
    const tts = await carregar();
    const { audio } = await tts.synthesize(texto, { lengthScale });
    return audio;
  });
  fila = tarefa.catch(() => {});
  const audio = await tarefa;

  cache.set(chave, audio);
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
  return audio;
}

module.exports = { sintetizar, carregar };