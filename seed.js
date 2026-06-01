import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, addDoc, collection } from "firebase/firestore";
import dotenv from "dotenv";

dotenv.config();

const firebaseConfig = {
    apiKey: process.env.VITE_FIREBASE_API_KEY,
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function seed() {
    try {
        console.log("Connecting to Firestore...");

        // 1. users
        // Create the specific user mentioned by the user
        console.log("Creating users...");
        await setDoc(doc(db, "users", "shlok_uid_demo"), {
            name: "Shlok Gupta",
            email: "shlok@vitstudent.ac.in",
            role: "teacher"
        });

        // Other collections (creating a dummy doc in each to instantiate the collection)
        const collectionsToCreate = [
            "classes",
            "enrollments",
            "sessions",
            "quizzes",
            "attempts",
            "attendance",
            "notifications",
            "badges",
            "recommendations",
            "risk_predictions"
        ];

        for (const coll of collectionsToCreate) {
            console.log(`Creating collection: ${coll}...`);
            await addDoc(collection(db, coll), {
                _init: true,
                createdAt: new Date().toISOString()
            });
        }

        console.log("✅ Successfully created all collections in the exact requested order!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Error seeding Firestore:", error);
        process.exit(1);
    }
}

seed();
