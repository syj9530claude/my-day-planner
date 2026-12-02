// 기본 노래 — 모두 저작권 보호 기간이 끝난 곡·민요의 멜로디만 (가사 없음)
// 새 곡을 넣을 때도 저작권이 끝난 곡만 넣어 주세요. 요즘 만화·가요 노래는 안 돼요.
// 표기: 음이름+옥타브/박자 (박자를 안 쓰면 1박), R = 쉼표, | = 마디(보기 편하게만)
// 흰 건반만으로 칠 수 있게 조를 골랐다. beats = 한 마디 박자, pickup = 못갖춘마디 박자
import { parseNotes } from '../lib/piano';

const TWINKLE_A = 'C4 C4 G4 G4 | A4 A4 G4/2 | F4 F4 E4 E4 | D4 D4 C4/2';
const TWINKLE_B = 'G4 G4 F4 F4 | E4 E4 D4/2';
const ODE_A = 'B4 B4 C5 D5 | D5 C5 B4 A4 | G4 G4 A4 B4';
const ODE_END = `${ODE_A} | A4/1.5 G4/0.5 G4/2`;
const JINGLE_A = 'E4 E4 E4/2 | E4 E4 E4/2 | E4 G4 C4/1.5 D4/0.5 | E4/4 | F4 F4 F4/1.5 F4/0.5 | F4 E4 E4 E4/0.5 E4/0.5';
const SILENT_A = 'G4/1.5 A4/0.5 G4 | E4/3';
const SILENT_B = `A4/2 A4 | C5/1.5 B4/0.5 A4 | ${SILENT_A}`;

export const SONGS = [
  { id: 's-scale', title: '도레미 계단', emoji: '🪜', level: 1, beats: 4, bpm: 100, notes: 'C4 D4 E4 F4 | G4 A4 B4 C5 | C5 B4 A4 G4 | F4 E4 D4 C4' },
  { id: 's-plane', title: '비행기', emoji: '✈️', level: 1, beats: 4, bpm: 108, notes: 'E4 D4 C4 D4 | E4 E4 E4/2 | D4 D4 D4/2 | E4 G4 G4/2 | E4 D4 C4 D4 | E4 E4 E4/2 | D4 D4 E4 D4 | C4/4' },
  { id: 's-twinkle', title: '작은 별', emoji: '⭐', level: 1, beats: 4, bpm: 104, notes: `${TWINKLE_A} | ${TWINKLE_B} | ${TWINKLE_B} | ${TWINKLE_A}` },
  {
    id: 's-butterfly', title: '나비야', emoji: '🦋', level: 1, beats: 4, bpm: 112,
    notes: 'G4 E4 E4/2 | F4 D4 D4/2 | C4 D4 E4 F4 | G4 G4 G4/2 | G4 E4 E4 E4 | F4 D4 D4/2 | C4 E4 G4 G4 | E4 E4 E4/2 | D4 D4 D4 D4 | D4 E4 F4/2 | E4 E4 E4 E4 | E4 F4 G4/2 | G4 E4 E4/2 | F4 D4 D4/2 | C4 E4 G4 G4 | E4 E4 E4/2',
  },
  { id: 's-london', title: '런던 다리', emoji: '🌉', level: 2, beats: 4, bpm: 112, notes: 'G4/1.5 A4/0.5 G4 F4 | E4 F4 G4/2 | D4 E4 F4/2 | E4 F4 G4/2 | G4/1.5 A4/0.5 G4 F4 | E4 F4 G4/2 | D4/2 G4/2 | E4 C4/3' },
  { id: 's-jacques', title: '자크 형제', emoji: '🔔', level: 2, beats: 4, bpm: 108, notes: 'G4 A4 B4 G4 | G4 A4 B4 G4 | B4 C5 D5/2 | B4 C5 D5/2 | D5/0.5 E5/0.5 D5/0.5 C5/0.5 B4 G4 | D5/0.5 E5/0.5 D5/0.5 C5/0.5 B4 G4 | G4 D4 G4/2 | G4 D4 G4/2' },
  { id: 's-birthday', title: '생일 축하 노래', emoji: '🎂', level: 2, beats: 3, pickup: 1, bpm: 100, notes: 'G4/0.5 G4/0.5 | A4 G4 C5 | B4/2 G4/0.5 G4/0.5 | A4 G4 D5 | C5/2 G4/0.5 G4/0.5 | G5 E5 C5 | B4 A4 F5/0.5 F5/0.5 | E5 C5 D5 | C5/2' },
  { id: 's-jingle', title: '징글벨', emoji: '🎄', level: 2, beats: 4, bpm: 132, notes: `${JINGLE_A} | E4 D4 D4 E4 | D4/2 G4/2 | ${JINGLE_A} | G4 G4 F4 D4 | C4/4` },
  { id: 's-ode', title: '기쁨의 노래 (베토벤)', emoji: '🎼', level: 3, beats: 4, bpm: 112, notes: `${ODE_A} | B4/1.5 A4/0.5 A4/2 | ${ODE_END} | A4 A4 B4 G4 | A4 B4/0.5 C5/0.5 B4 G4 | A4 B4/0.5 C5/0.5 B4 A4 | G4 A4 D4/2 | ${ODE_END}` },
  { id: 's-silent', title: '고요한 밤', emoji: '🌙', level: 3, beats: 3, bpm: 92, notes: `${SILENT_A} | ${SILENT_A} | D5/2 D5 | B4/3 | C5/2 C5 | G4/3 | ${SILENT_B} | ${SILENT_B} | D5/2 D5 | F5/1.5 D5/0.5 B4 | C5/3 | E5/3 | C5 G4 E4 | G4/1.5 F4/0.5 D4 | C4/3` },
].map((s) => ({ ...s, notes: parseNotes(s.notes) }));
