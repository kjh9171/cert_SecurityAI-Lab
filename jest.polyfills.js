// jsdom 환경에는 TextEncoder/TextDecoder 가 없어 Prisma 클라이언트를 불러오는 테스트가 실패한다
const { TextEncoder, TextDecoder } = require('node:util'); // Node 내장 구현
global.TextEncoder = global.TextEncoder || TextEncoder; // 없을 때만 보충
global.TextDecoder = global.TextDecoder || TextDecoder; // 없을 때만 보충
