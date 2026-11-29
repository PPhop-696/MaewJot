/* MaewJot · Firebase connection (Firestore + Google sign-in). Loaded only on the hosted site. */
(function(){
  if(!window.firebase) return;
  const cfg={
    apiKey:"AIzaSyCcJjdovaWoHLtSkkYXTKR1pOkw0Hc1-iE",
    authDomain:"maewjot.firebaseapp.com",
    projectId:"maewjot",
    storageBucket:"maewjot.firebasestorage.app",
    messagingSenderId:"433363472163",
    appId:"1:433363472163:web:f6912ca3bed67da0300696"
  };
  firebase.initializeApp(cfg);
  const auth=firebase.auth();
  const db=firebase.firestore();
  /* keep a copy on the phone: opens instantly and works offline, syncs when back online */
  let persist='pending';
  try{ db.enablePersistence({synchronizeTabs:true}).then(()=>{persist='ok';}).catch(()=>{persist='fail';}); }catch(e){ persist='fail'; }
  const provider=()=>{ const p=new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({prompt:'select_account'}); return p; };
  window.MJFB={
    db, auth,
    persist:()=>persist,
    waitUser:()=>new Promise(r=>{ const off=auth.onAuthStateChanged(u=>{ off(); r(u); }); }),
    signIn:async()=>{
      try{ await auth.signInWithPopup(provider()); }
      catch(e){
        if(e&&(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment'||e.code==='auth/cancelled-popup-request')) await auth.signInWithRedirect(provider());
        else throw e;
      }
    },
    signOut:()=>auth.signOut()
  };
})();
