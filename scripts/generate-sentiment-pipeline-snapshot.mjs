import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  env,
  AutoTokenizer,
  AutoModelForSequenceClassification,
} from '../node_modules/@huggingface/transformers/dist/transformers.node.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const siteRoot = resolve(__dirname, '..')

const outputPath = resolve(siteRoot, 'src/data/fouilles/deplier-un-pipeline-transformers-default.json')
const cacheDir = resolve(siteRoot, '.cache/transformers')

const checkpointInputs = [
  {
    title: 'DistilBERT SST-2',
    meta: 'Sentiment · Anglais · 2 classes',
    checkpoint: 'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
    sentences: [
      "I've been waiting for a HuggingFace course my whole life.",
      'I hate this so much!',
    ],
  },
  {
    title: 'Twitter RoBERTa',
    meta: 'Sentiment · Tweets · 3 classes',
    checkpoint: 'Xenova/twitter-roberta-base-sentiment-latest',
    sentences: [
      'Stuck in traffic again... this city is exhausting 😩',
      "New update just dropped and it's actually pretty smooth 🔥",
      'Train at 8:42, coffee first, meeting at 10.',
    ],
  },
  {
    title: 'BERT multilingual',
    meta: 'Avis · Multilingue · 5 classes',
    checkpoint: 'Xenova/bert-base-multilingual-uncased-sentiment',
    sentences: [
      "Le produit est arrivé cassé et le support n'a jamais répondu.",
      'Correct pour le prix, mais la finition laisse à désirer.',
      'Excellent achat, solide, rapide et très agréable à utiliser.',
    ],
  },
]

env.allowLocalModels = false
env.cacheDir = cacheDir

const tensorRows = (tensor) => {
  const [rows, cols] = tensor.dims
  const data = Array.from(tensor.data).map(Number)
  const out = []

  for (let row = 0; row < rows; row += 1) {
    out.push(data.slice(row * cols, (row + 1) * cols))
  }

  return out
}

const softmax = (row) => {
  const max = Math.max(...row)
  const exps = row.map((value) => Math.exp(value - max))
  const sum = exps.reduce((a, b) => a + b, 0)
  return exps.map((value) => value / sum)
}

const buildCheckpointSnapshot = async ({ title, meta, checkpoint, sentences }) => {
  console.log(`[snapshot] ${title}…`)

  const tokenizer = await AutoTokenizer.from_pretrained(checkpoint)
  const model = await AutoModelForSequenceClassification.from_pretrained(checkpoint, { dtype: 'q8' })

  const idToToken = new Map()
  for (const [token, id] of tokenizer.get_vocab()) {
    idToToken.set(Number(id), String(token))
  }

  const inputs = tokenizer(sentences, { padding: true, truncation: true })
  const outputs = await model(inputs)

  const ids = tensorRows(inputs.input_ids)
  const attention = tensorRows(inputs.attention_mask)
  const logits = tensorRows(outputs.logits)
  const tokens = ids.map((row) => row.map((id) => idToToken.get(id) ?? String(id)))
  const probabilities = logits.map(softmax)
  const labels = model.config.id2label ?? { 0: 'NEGATIVE', 1: 'POSITIVE' }

  const verdicts = probabilities.map((row, index) => {
    const bestIndex = row.indexOf(Math.max(...row))
    return {
      sentence: sentences[index],
      probabilities: row,
      label: labels[String(bestIndex)] ?? String(bestIndex),
    }
  })

  return {
    title,
    meta,
    checkpoint,
    sentences,
    tokens,
    ids,
    attention,
    logits,
    probabilities,
    labels,
    verdicts,
  }
}

const main = async () => {
  console.log('[snapshot] Génération de deplier-un-pipeline-transformers…')

  const entries = await Promise.all(
    checkpointInputs.map(async (input) => [input.checkpoint, await buildCheckpointSnapshot(input)]),
  )

  const snapshot = {
    schemaVersion: 2,
    defaultCheckpoint: checkpointInputs[0].checkpoint,
    checkpoints: Object.fromEntries(entries),
  }

  await mkdir(dirname(outputPath), { recursive: true })
  await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`)

  console.log(`[snapshot] Écrit ${outputPath}`)
}

main().catch((error) => {
  console.error('[snapshot] Échec de génération du snapshot pipeline.', error)
  process.exitCode = 1
})
