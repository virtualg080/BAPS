/* Shim google.script.run -> fetch ke Apps Script Web App */
(function () {
  var TOKEN_KEY = 'ccv_admin_token';
  function api(fn, args) {
    var url = (window.APP_CONFIG || {}).API_URL;
    if (!url || url.indexOf('GANTI_') >= 0) return Promise.reject(new Error('API_URL belum diisi di config.js'));
    var token = null; try { token = localStorage.getItem(TOKEN_KEY); } catch (e) {}
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fn, args: args, token: token }),
      redirect: 'follow'
    }).then(function (r) { return r.text(); }).then(function (t) {
      var j; try { j = JSON.parse(t); } catch (e) { throw new Error('Respon server tidak valid. Pastikan deployment "Anyone" & URL /exec benar.'); }
      if (!j.ok) throw new Error(j.error || 'Terjadi kesalahan server');
      return j.result;
    });
  }
  function makeRunner(ok, fail) {
    return new Proxy({}, {
      get: function (_, name) {
        if (name === 'withSuccessHandler') return function (f) { return makeRunner(f, fail); };
        if (name === 'withFailureHandler') return function (f) { return makeRunner(ok, f); };
        if (name === 'withUserObject') return function () { return makeRunner(ok, fail); };
        if (typeof name !== 'string' || name === 'then') return undefined;
        return function () {
          var args = Array.prototype.slice.call(arguments);
          var p = (name === 'getWebAppUrl')
            ? Promise.resolve(location.origin + location.pathname)
            : api(name, args);
          p.then(function (res) { if (ok) ok(res); })
           .catch(function (err) { if (fail) fail(err); else console.error(name, err); });
        };
      }
    });
  }
  window.google = window.google || {};
  window.google.script = window.google.script || {};
  window.google.script.run = makeRunner(null, null);
  window.google.script.url = {
    getLocation: function (cb) {
      var p = {}; new URLSearchParams(location.search).forEach(function (v, k) { p[k] = v; });
      cb({ parameter: p, parameters: p, hash: location.hash.slice(1), queryString: location.search.slice(1) });
    }
  };
})();
