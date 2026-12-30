// The preview is one page, so addresses such as /pricing are handled here and not by a server.
export const nav = {
  pathname: '/', search: '', show: null,
  assign(to) { const u = new URL(to, 'https://preview.invalid'); this.pathname = u.pathname; this.search = u.search; this.show(); },
  replace(to) { this.assign(to); }, reload() { this.show(); },
};
