// Small drawn heads of the six characters, for the room and the results.
const skin = '#f0b98d', eyes = '<circle cx="17" cy="25" r="2" fill="#2a3160"/><circle cx="27" cy="25" r="2" fill="#2a3160"/>', smile = '<path d="M18 30q4 3.5 8 0" fill="none" stroke="#2a3160" stroke-width="2" stroke-linecap="round"/>', head = (c = skin) => `<rect x="9.5" y="12" width="25" height="25" rx="11" fill="${c}"/>`;
const F = {
  chaichi: head() + '<path d="M9 19q0-12 13-12t13 12z" fill="#fff"/><path d="M9 19h26v3H9z" fill="#e8432e"/>' + eyes + '<path d="M13 31q4.5-5 9-1 4.5-4 9 1-4.5 2.5-9 .5-4.5 2-9-.5" fill="#3a2a26"/>',
  goalie: head('#d9986a') + '<path d="M9 20q0-12 13-12t13 12z" fill="#2a3160"/><path d="M8 17h28v5H8z" fill="#ffc531"/>' + eyes + smile,
  bibi: '<path d="M6 38V20Q6 6 22 6t16 14v18z" fill="#7a5cff"/><rect x="12" y="13" width="20" height="23" rx="9.5" fill="#f3c6a0"/>' + '<g fill="#fff" stroke="#2a3160" stroke-width="1.8"><circle cx="17.5" cy="24" r="4"/><circle cx="26.5" cy="24" r="4"/></g><circle cx="17.5" cy="24" r="1.4" fill="#2a3160"/><circle cx="26.5" cy="24" r="1.4" fill="#2a3160"/><path d="M19 31.5q3 2.5 6 0" fill="none" stroke="#2a3160" stroke-width="2" stroke-linecap="round"/>',
  baker: head() + '<path d="M11 20v-6Q5 12 8 7t9-3q5-4 10 0 7-2 9 3t-3 7v6z" fill="#fff"/><path d="M11 17h22v4H11z" fill="#e6dcc6"/>' + eyes + smile,
  mechanic: head('#d9986a') + '<path d="M9 19q0-11 13-11t13 11z" fill="#0f8a7d"/><path d="M5 18h22v4H5z" fill="#0b6b61"/>' + eyes + '<path d="M16 31h12" stroke="#2a3160" stroke-width="2.5" stroke-linecap="round"/>',
  gamer: head() + '<path d="M9 21q-1-13 13-13t13 13q-5-5-13-5T9 21" fill="#3a2a26"/><path d="M8 23Q8 5 22 5t14 18" fill="none" stroke="#e8432e" stroke-width="3"/><rect x="5" y="20" width="6" height="10" rx="3" fill="#e8432e"/><rect x="33" y="20" width="6" height="10" rx="3" fill="#e8432e"/>' + eyes + smile,
};
export const face = key => `<svg viewBox="0 0 44 44" aria-hidden="true">${F[key] || ''}</svg>`;
