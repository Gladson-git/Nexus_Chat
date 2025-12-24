import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
const firebaseConfig = {
  apiKey: "AIzaSyAM1xGxj_qVu0JUgnEN_haD4rPl-hTVq8s",
  authDomain: "nexus-chat-44c98.firebaseapp.com",
  projectId: "nexus-chat-44c98",
  storageBucket: "nexus-chat-44c98.firebasestorage.app",
  messagingSenderId: "761198430280",
  appId: "1:761198430280:web:367eddc92060737e23f07d"
};
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);