import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyA1vsN3O6jot362HYkkeiLFnm1LwBczxbg",
  authDomain: "hospital-queue-system-20006.firebaseapp.com",
  projectId: "hospital-queue-system-20006",
  storageBucket: "hospital-queue-system-20006.firebasestorage.app",
  messagingSenderId: "998924659989",
  appId: "1:998924659989:web:6fc78718b482ac156e4d1c",
  measurementId: "G-8453C9SDNP"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// =====================
// 🔹 Registration
// =====================
window.registerUser = async function() {
  const name = document.getElementById("name").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const role = document.getElementById("role").value;

  if (!name || !email || !password) {
    alert("All fields are required!");
    return;
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    await setDoc(doc(db, "users", user.uid), {
      name,
      email,
      role,
      createdAt: serverTimestamp()
    });

    alert("Registration Successful!");
  } catch (error) {
    alert(error.message);
  }
};

// =====================
// 🔹 Login
// =====================
window.loginUser = async function() {
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;

  if (!email || !password) {
    alert("Enter email & password!");
    return;
  }

  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    const userDoc = await getDoc(doc(db, "users", user.uid));
    if (userDoc.exists()) {
      const role = userDoc.data().role;
      if (role === "admin") window.location.href = "admin.html";
      else window.location.href = "patient.html";
    }
  } catch (error) {
    alert("Login Error: " + error.message);
  }
};

// =====================
// 🔹 Admin: Add Doctor
// =====================
window.addDoctor = async function() {
  const name = document.getElementById("doctorName").value;
  const department = document.getElementById("department").value;
  const days = document.getElementById("availableDays").value;
  const time = document.getElementById("timeSlot").value;

  if (!name || !department || !days || !time) {
    alert("All fields required!");
    return;
  }

  try {
    await addDoc(collection(db, "doctors"), {
      name,
      department,
      availableDays: days,
      timeSlot: time,
      createdAt: serverTimestamp()
    });

    alert("Doctor Added Successfully!");
    loadAdminDoctors();
  } catch (error) {
    alert(error.message);
  }
};

// =====================
// 🔹 Admin: Load Doctors
// =====================
window.loadAdminDoctors = async function() {
  const container = document.getElementById("adminDoctorList");
  if (!container) return;

  container.innerHTML = "";

  const querySnapshot = await getDocs(collection(db, "doctors"));

  if (querySnapshot.empty) {
    container.innerHTML = "<p>No doctors added yet.</p>";
    return;
  }

  querySnapshot.forEach((docSnap) => {
    const doctor = docSnap.data();
    const docId = docSnap.id;

    const div = document.createElement("div");
    div.innerHTML = `
      <p>
        ${doctor.name} | ${doctor.department} | ${doctor.availableDays} | ${doctor.timeSlot}
        <button onclick="deleteDoctor('${docId}')">Delete</button>
      </p>
      <hr>
    `;
    container.appendChild(div);
  });
};

// =====================
// 🔹 Admin: Delete Doctor
// =====================
window.deleteDoctor = async function(docId) {
  if (!confirm("Delete this doctor?")) return;

  await deleteDoc(doc(db, "doctors", docId));
  alert("Doctor deleted!");
  loadAdminDoctors();
};

// =====================
// 🔹 Admin: Load All Appointments
// =====================
window.loadAdminAppointments = async function() {
  const container = document.getElementById("adminAppointments");
  if (!container) return;

  container.innerHTML = "";

  const querySnapshot = await getDocs(collection(db, "appointments"));

  if (querySnapshot.empty) {
    container.innerHTML = "<p>No appointments found.</p>";
    return;
  }

  for (const docSnap of querySnapshot.docs) {
    const data = docSnap.data();

    const doctorDoc = await getDoc(doc(db, "doctors", data.doctorId));
    const doctor = doctorDoc.exists() ? doctorDoc.data() : { name: "Unknown" };

    const patientDoc = await getDoc(doc(db, "users", data.patientId));
    const patient = patientDoc.exists() ? patientDoc.data() : { name: "Unknown" };

    const div = document.createElement("div");
    div.innerHTML = `
      <p>
        Patient: ${patient.name} <br>
        Doctor: ${doctor.name} <br>
        Date: ${data.date}
      </p>
      <hr>
    `;

    container.appendChild(div);
  }
};

// =====================
// 🔹 Patient: Load Doctors
// =====================
window.loadDoctors = async function() {
  const doctorListDiv = document.getElementById("doctorList");
  const selectDoctor = document.getElementById("selectDoctor");

  if (doctorListDiv) doctorListDiv.innerHTML = "";
  if (selectDoctor) selectDoctor.innerHTML = "<option value=''>Select Doctor</option>";

  const querySnapshot = await getDocs(collection(db, "doctors"));

  querySnapshot.forEach((docSnap) => {
    const doctor = docSnap.data();
    const docId = docSnap.id;

    if (doctorListDiv) {
      const p = document.createElement("p");
      p.innerText = `${doctor.name} | ${doctor.department}`;
      doctorListDiv.appendChild(p);
    }

    if (selectDoctor) {
      const option = document.createElement("option");
      option.value = docId;
      option.innerText = `${doctor.name} (${doctor.department})`;
      selectDoctor.appendChild(option);
    }
  });
};

// =====================
// 🔹 Patient: Book Appointment
// =====================
window.bookAppointment = async function() {
  const doctorId = document.getElementById("selectDoctor").value;
  const date = document.getElementById("appointmentDate").value;

  if (!doctorId || !date) {
    alert("Select doctor and date!");
    return;
  }

  const patient = auth.currentUser;
  if (!patient) {
    alert("Login first!");
    return;
  }

  await addDoc(collection(db, "appointments"), {
    doctorId,
    patientId: patient.uid,
    date,
    createdAt: serverTimestamp()
  });

  alert("Appointment Booked!");
  loadMyAppointments();
};

// =====================
// 🔹 Patient: Load My Appointments
// =====================
window.loadMyAppointments = async function() {
  const container = document.getElementById("myAppointments");
  if (!container) return;

  container.innerHTML = "";
  const user = auth.currentUser;
  if (!user) return;

  const q = query(collection(db, "appointments"), where("patientId", "==", user.uid));
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) {
    container.innerHTML = "<p>No appointments yet.</p>";
    return;
  }

  for (const docSnap of querySnapshot.docs) {
    const data = docSnap.data();

    const doctorDoc = await getDoc(doc(db, "doctors", data.doctorId));
    const doctor = doctorDoc.exists() ? doctorDoc.data() : { name: "Unknown" };

    const div = document.createElement("div");
    div.innerHTML = `
      <p>
        Doctor: ${doctor.name} <br>
        Date: ${data.date}
      </p>
      <button onclick="cancelAppointment('${docSnap.id}')">Cancel</button>
      <hr>
    `;

    container.appendChild(div);
  }
};

// =====================
// 🔹 Cancel Appointment
// =====================
window.cancelAppointment = async function(id) {
  if (!confirm("Cancel this appointment?")) return;

  await deleteDoc(doc(db, "appointments", id));
  alert("Cancelled!");
  loadMyAppointments();
};

// =====================
// 🔹 Auto Load After Login
// =====================
onAuthStateChanged(auth, (user) => {
  if (user) {

    // Patient page
    if (document.getElementById("doctorList") || document.getElementById("myAppointments")) {
      loadDoctors();
      loadMyAppointments();
    }

    // Admin page
    if (document.getElementById("adminDoctorList")) {
      loadAdminDoctors();
    }

    if (document.getElementById("adminAppointments")) {
      loadAdminAppointments();
    }
  }
});