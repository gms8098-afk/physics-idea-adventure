# 《물리 이데아 모험: 원소의 계곡》 에셋 가이드

## 1. 완료된 수채화 4동작 캐릭터 스프라이트 (`assets/characters/`)
- `char_01_kini_sheet.png` / `char_01_kini.png` (키니)
- `char_02_gramong_sheet.png` / `char_02_gramong.png` (그라몽)
- `char_03_lug_sheet.png` / `char_03_lug.png` (루그)
- `char_04_tor_sheet.png` / `char_04_tor.png` (또르)

## 2. SVG로 동작 중이며 추후 PNG 교체 가능한 항목 (`assets/svg/`)
이미지 생성 쿼터 복구 뒤 아래 PNG 파일로 교체하고 `js/engine/assets.js`의 `RASTER_CHARS` 목록(또는 해당 경로)에 등록하면 즉시 교체됩니다!
- 나머지 물리 이데아 6종(4동작 `1024×256` + 초상화 `256×256`):
  - `char_05_hani`, `char_06_atomy`, `char_07_heatraptor`, `char_08_timos`, `char_09_makeobi`, `char_10_enos`
- 동물/몬스터 10종 (`mon_*.svg`)
- 주기율표 원소 보스 10종 (`boss_01_H.svg` ~ `boss_10_Ne.svg`)
- 과학자 7명 초상화 (`sci_01_galileo.svg` ~ `sci_07_rutherford.svg`)
- 베이스캠프 거점/장식 (`camp_mirror_altar.svg`, `camp_forge_anvil.svg`, `camp_storybook_shelf.svg`, 등)
