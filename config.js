// 여행 기본값과 Firebase 연결 정보. firebase 값이 비어 있으면 이 기기에만 저장되는 미리보기로 열려요.
export const TRIP = { start: '2027-01-13', days: 4, arr: '08:15', dep: '09:15', title: '후쿠오카 3박 4일',
  fl: { 0: ['인천 T2', '06:55', '후쿠오카', '08:15'], 3: ['후쿠오카', '09:15', '인천 T2', '10:45'] } }; // arr: 첫날 도착, dep: 마지막 날 출발
export const PREVIEW = null; // 미리보기에만 쓰는 이름과 예약. 공개되는 곳에는 넣지 마세요.
// 웹에 공개되는 연결 값이에요. 누가 읽고 쓸 수 있는지는 Firebase 보안 규칙이 정해요.
export const FIREBASE = {
  apiKey: 'AIzaSyDjXepdxxb9s79WxiC5lh3fZZEKG33E9m4',
  authDomain: 'fukuoka-trip-4e103.firebaseapp.com',
  projectId: 'fukuoka-trip-4e103',
  appId: '1:983864445264:web:60797a1f77279ed5038455'
};
