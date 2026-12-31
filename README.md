# VitaPet DR 사용자 안내 페이지

AWS 서울 리전 장애 때 사용자에게 보여 주는 정적 안내 페이지입니다. 빌드 과정 없이 HTML, CSS, JS만 사용하며 Azure Blob Storage 정적 웹사이트로 호스팅합니다.

## 상태 바꾸기

화면은 `status.json`을 30초마다 읽습니다. 화면을 바꾸려면 Blob의 `status.json`만 새로 올립니다.

| 필드 | 설명 |
| --- | --- |
| `state` | `outage`(연결 불가), `recovering`(복구 중), `restored`(정상화) |
| `startedAt` | 장애 발생 시각 |
| `expectedAt` | 예상 복구 시각. `null`이면 `startedAt` + 30분(RTO 목표) |
| `updatedAt` | 최근 업데이트 시각 |
| `restoredAt` | 복구 완료 시각 |

시각은 시간대를 포함한 ISO 8601로 적습니다. 예: `2026-12-30T19:49:58+09:00`. 비어 있으면 화면에 "확인 중"으로 나옵니다.

`status.json`은 누구나 볼 수 있으므로 내부 정보를 넣지 않습니다.

## 로컬 실행

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

화면: `http://127.0.0.1:8000/`

## Blob 정적 웹사이트 설정

- 인덱스 문서와 오류 문서를 모두 `index.html`로 지정합니다. `/hospitals` 같은 기존 서비스 경로로 들어와도 안내 페이지가 나옵니다.
- `$web` 컨테이너에는 `index.html`, `status.json`, `css/`, `js/`, `images/`만 올립니다.
- `index.html`과 `status.json`은 `Cache-Control: no-cache`로 올립니다. 앞단에 CDN이나 Front Door를 두면 `status.json`은 캐시에서 제외합니다.
