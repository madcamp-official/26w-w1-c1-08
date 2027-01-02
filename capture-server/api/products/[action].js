// Vercel이 /api/products/capture, read-page, read-link, match, stock, track 요청마다 실행합니다.
import { handle } from '../../app.js'

export default { fetch: handle }
