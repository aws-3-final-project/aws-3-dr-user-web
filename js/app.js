'use strict'

const STATUS_URL = '/status.json'
const POLL_MS = 30 * 1000
const TIMEOUT_MS = 8 * 1000
const RTO_MS = 30 * 60 * 1000 // expectedAt이 없으면 장애 발생 시각 + RTO 목표(30분)

const SAD = { src: '/images/puppy.webp', alt: '눈물을 흘리며 미안해하는 강아지' }
const HAPPY = { src: '/images/smile.webp', alt: '활짝 웃는 강아지' }

const VIEWS = {
  outage: {
    title: '서비스에 연결할 수 없습니다',
    message: '잠시 후 다시 시도해 주세요.',
    puppy: SAD,
  },
  recovering: {
    title: '서비스를 복구하고 있어요',
    message: '일시적인 장애로 병원 검색과 예약이 어렵습니다.\n이용에 불편을 드려 죄송합니다.',
    label: '복구 중',
    puppy: SAD,
  },
  restored: {
    title: '서비스가 정상화되었습니다',
    message: '이제 병원 검색과 예약을 다시 이용하실 수 있습니다.\n기다려 주셔서 감사합니다.',
    label: '정상 운영',
    puppy: HAPPY,
  },
}

const $ = (id) => document.getElementById(id)
const parse = (value) => (value ? Date.parse(value) : NaN)

const clock = (ms) =>
  new Date(ms).toLocaleTimeString('ko-KR', { hourCycle: 'h23', timeZone: 'Asia/Seoul' }) + ' KST'
const day = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' })
const timeText = (ms) => (Number.isNaN(ms) ? '확인 중' : clock(ms))

function etaText(status) {
  const started = parse(status.startedAt)
  const explicit = parse(status.expectedAt)
  const eta = Number.isNaN(explicit) ? started + RTO_MS : explicit
  if (Number.isNaN(eta)) return '확인 중'
  if (Date.now() >= eta) return '복구 지연 · 예상 시각 재확인 중'
  return (day(eta) > day(Date.now()) ? '다음 날 ' : '') + clock(eta)
}

function render(status) {
  const view = VIEWS[status.state]
  const restored = status.state === 'restored'

  $('title').textContent = view.title
  $('message').textContent = view.message
  $('puppy').src = view.puppy.src
  $('puppy').alt = view.puppy.alt

  $('details').hidden = status.state === 'outage' || Boolean(status.moved)
  $('state').textContent = view.label || ''
  $('started').textContent = timeText(parse(status.startedAt))
  $('eta-row').hidden = restored
  $('eta').textContent = etaText(status)
  $('updated-label').textContent = restored ? '복구 완료' : '최근 업데이트'
  $('updated').textContent = timeText(parse(restored ? status.restoredAt : status.updatedAt))
}

async function fetchStatus() {
  const res = await fetch(STATUS_URL, {
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  // 도메인이 서비스로 돌아가면 aws-3-web의 SPA 폴백이 status.json 대신 HTML을 200으로 준다
  if ((res.headers.get('content-type') || '').includes('text/html')) {
    return { state: 'restored', moved: true }
  }
  const status = await res.json()
  if (!status || !Object.hasOwn(VIEWS, status.state)) throw new Error('Invalid status.json')
  return status
}

let current = null

async function refresh() {
  try {
    current = await fetchStatus()
    render(current)
    return true
  } catch (error) {
    console.warn('상태 확인 실패:', error)
    // 한 번이라도 확인했다면 마지막 상태를 유지한다
    render(current || { state: 'outage' })
    return false
  }
}

$('check').addEventListener('click', async () => {
  $('check').disabled = true
  const ok = await refresh()
  $('checked').textContent = `${ok ? '확인 완료' : '상태를 확인하지 못했습니다'} · ${clock(Date.now())}`
  $('check').disabled = false
})

refresh()
setInterval(refresh, POLL_MS)
