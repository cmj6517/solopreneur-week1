/* 1주차 강의 포털 — 강의 데이터 레지스트리
   data/lecture1.js ~ lecture4.js 가 각각 W1.register({...}) 로 강의를 등록합니다. */
window.W1 = window.W1 || {
  lectures: [],
  register(lecture) { this.lectures.push(lecture); }
};
