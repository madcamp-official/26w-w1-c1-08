// Gemini에게 사진을 보여 주고 답을 받는 곳입니다. 장바구니(readCart.js)와 상품 화면(readPage.js)이 함께 씁니다.
import { ApiError, GoogleGenAI, FinishReason, MediaResolution, ThinkingLevel } from '@google/genai'

export const MODEL = process.env.CAPTURE_MODEL || 'gemini-3.5-flash-lite'
// 위 모델이 붐비거나 늦으면 차례로 씁니다. 쉼표로 여러 개를 적을 수 있습니다.
export const BACKUP_MODELS = (process.env.CAPTURE_BACKUP_MODEL || 'gemini-helium,gemini-3.1-flash-lite').split(',').map((m) => m.trim()).filter((m) => m && m !== MODEL)
const WAIT = 25_000 // 모델 하나를 기다리는 시간. 보통 2~10초 안에 답합니다.
const TOTAL = 85_000 // 모두 합쳐 기다리는 시간. 화면은 100초까지 기다립니다.
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { timeout: WAIT, retryOptions: { attempts: 1 } },
})

// 키와 모델이 되는지 짧은 글로 확인합니다.
export const ping = (model) => ai.models.generateContent({
  model, contents: '확인이라고만 답하세요.', config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
})

// 오류를 사용자가 할 일로 바꿉니다.
export function explain(e) {
  const status = e instanceof ApiError ? e.status : 0
  if ([401, 403].includes(status) || (status === 400 && /api key/i.test(e.message))) return { status: 500, message: 'AI 키를 확인해 주세요.' }
  if (status === 404) return { status: 500, message: 'AI 모델 이름을 확인해 주세요. .env의 CAPTURE_MODEL에 있어요.' }
  if (status === 429) return { status: 503, message: 'AI 사용 한도에 닿았어요. 잠시 뒤 다시 시도하거나 상품 링크로 담아 주세요.' }
  if (status >= 500) return { status: 503, message: 'AI 서버가 붐벼요. 잠시 뒤 다시 시도하거나 상품 링크로 담아 주세요.' }
  if (['AbortError', 'TimeoutError'].includes(e.name)) return { status: 504, message: 'AI가 제때 답하지 않았어요. 잠시 뒤 다시 시도하거나 상품 링크로 담아 주세요.' }
  if (e instanceof TypeError && /fetch/.test(e.message)) return { status: 502, message: 'AI 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.' }
  return { status: 502, message: '캡처를 읽지 못했어요. 다시 시도하거나 상품 링크로 담아 주세요.' }
}

// 사진과 설명(guide)을 보내고 schema 모양의 답을 받습니다. images: [{ type: 'image/jpeg', data: base64 }]
// 붐빔(503)은 잠깐이면 풀릴 때가 많아 같은 모델로 한 번 더 해 보고, 그래도 안 되면 다음 모델로 넘어갑니다.
export async function ask(images, guide, schema) {
  const end = Date.now() + TOTAL
  let first // 모두 실패하면 처음 오류를 알립니다.
  for (const [n, model] of [MODEL, ...BACKUP_MODELS].entries()) {
    for (let again = n === 0; ; again = false) {
      if (first && Date.now() + WAIT > end) throw first
      try {
        return await askOne(model, images, guide, schema)
      } catch (e) {
        const status = e instanceof ApiError ? e.status : 0
        const late = ['AbortError', 'TimeoutError'].includes(e.name)
        if (!late && status < 500 && ![404, 429].includes(status)) throw e
        first ??= e
        console.log(`${model} ${late ? `${WAIT / 1000}초 안에 답 없음` : `응답 ${status}`}`)
        if (!again || status < 500) break
        await new Promise((done) => setTimeout(done, 1_500))
      }
    }
  }
  throw first
}

async function askOne(model, images, guide, schema) {
  const response = await ai.models.generateContent({
    model,
    contents: [{
      role: 'user',
      parts: [
        ...images.map(({ type, data }) => ({ inlineData: { mimeType: type, data } })),
        { text: guide },
      ],
    }],
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: schema,
      mediaResolution: MediaResolution.MEDIA_RESOLUTION_HIGH, // 작은 글자를 읽어야 합니다.
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      maxOutputTokens: 16000,
    },
  })
  const reason = response.candidates?.[0]?.finishReason ?? response.promptFeedback?.blockReason
  if (reason !== FinishReason.STOP) throw new Error(`읽지 못함: ${reason}`)
  return JSON.parse(response.text)
}
