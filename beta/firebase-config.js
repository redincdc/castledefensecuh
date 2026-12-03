/* Optional Firebase web client config for the beta build. See play/firebase-config.js.
   Null keeps the beta playable with on-device scores and no API key in source. */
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
