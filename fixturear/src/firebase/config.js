import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey:            "AIzaSyAnBVROlu43j90Me8ppDWi8-0EOfrzoqX4",
  authDomain:        "fixturear.firebaseapp.com",
  projectId:         "fixturear",
  storageBucket:     "fixturear.firebasestorage.app",
  messagingSenderId: "595721914594",
  appId:             "1:595721914594:web:b41558781e45fdff90b6bb",
  measurementId:     "G-C82PBVM75P"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db   = getFirestore(app);
export default app;
