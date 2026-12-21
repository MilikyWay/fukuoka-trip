// 여행 기본값과 Firebase 연결 정보. firebase 값이 비어 있으면 이 기기에만 저장되는 미리보기로 열려요.
export const TRIP = { start: '2027-01-13', days: 4, arr: '08:15', dep: '09:15', title: '후쿠오카 3박 4일',
  fl: { 0: ['인천 T2', '06:55', '후쿠오카', '08:15'], 3: ['후쿠오카', '09:15', '인천 T2', '10:45'] } }; // arr: 첫날 도착, dep: 마지막 날 출발
export const PREVIEW = null; // 미리보기에만 쓰는 이름과 예약. 공개되는 곳에는 넣지 마세요.
export const FIREBASE = null;
/* Firebase 콘솔에서 받은 값을 이렇게 넣으세요 (firebase = null 대신):
export const FIREBASE = {
  apiKey: '...', authDomain: '...', projectId: '...', appId: '...'
};
*/
