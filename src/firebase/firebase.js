import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAz_XYJbHST5lKReU-UTpqT_R9l3nl7-RU",
  authDomain: "project-3-e7e0d.firebaseapp.com",
  projectId: "project-3-e7e0d",
  storageBucket: "project-3-e7e0d.firebasestorage.app",
  messagingSenderId: "631191844225",
  appId: "1:631191844225:web:8cb252466f224081792480"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);