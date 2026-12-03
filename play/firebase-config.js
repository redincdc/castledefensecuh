/* Castle Defense Cuh — optional Firebase web client config (v5.29).
   CDC_FIREBASE_CONFIG stays null unless you opt in. The game still plays, and
   scores are kept on this device.

   Cloud scores need a web config from the Firebase console. That apiKey is a
   client identifier, not a server secret, but GitHub secret scanning flags it
   and an unrestricted key can be abused. The key that used to be hardcoded in
   game.js was removed on purpose. It is still in git history, so rotate it in
   Google Cloud and do not paste it back.

   Before you set a new config:
   1. Create a browser key restricted to this site's HTTP referrers and to
      Firebase Authentication / Realtime Database only.
   2. Lock Realtime Database rules so a client can write only its own score.
   Then assign window.CDC_FIREBASE_CONFIG = { apiKey, authDomain, databaseURL,
   projectId, storageBucket, appId }.
*/
window.CDC_FIREBASE_CONFIG = null;

window.cdcFirebaseConfig = function () {
    var c = window.CDC_FIREBASE_CONFIG;
    if (!c || typeof c !== 'object') return null;
    if (!c.apiKey || !c.databaseURL || !c.projectId) return null;
    if (String(c.apiKey).indexOf('YOUR_') === 0) return null;
    return c;
};

window.cdcLoadFirebaseSdk = function () {
    if (window.firebase && firebase.initializeApp && firebase.auth && firebase.database) {
        return Promise.resolve(true);
    }
    if (window._cdcFbSdk) return window._cdcFbSdk;
    var srcs = [
        'https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js',
        'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth-compat.js',
        'https://www.gstatic.com/firebasejs/10.12.0/firebase-database-compat.js'
    ];
    window._cdcFbSdk = new Promise(function (resolve) {
        var i = 0;
        var next = function () {
            if (i >= srcs.length) {
                resolve(!!(window.firebase && firebase.database));
                return;
            }
            var s = document.createElement('script');
            s.src = srcs[i++];
            s.onload = next;
            s.onerror = function () { resolve(false); };
            document.head.appendChild(s);
        };
        next();
    });
    return window._cdcFbSdk;
};
