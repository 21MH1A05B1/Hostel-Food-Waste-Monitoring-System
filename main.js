
// main.js

document.addEventListener("DOMContentLoaded", () => {
    // ----- Basic Helpers -----
    const getToday = () => new Date().toISOString().split("T")[0];

    const getData = (key) => JSON.parse(localStorage.getItem(key)) || [];
    const setData = (key, value) => localStorage.setItem(key, JSON.stringify(value));

    // Current logged-in user (from auth.js registration/login)
    const currentUser = JSON.parse(localStorage.getItem("user"));
    const userEmail = currentUser ? currentUser.email : null;

    if (!currentUser) {
        // No user -> go back to login
        window.location.href = "index.html";
        return;
    }

    // Set username in navbar
    const currentUserNameEl = document.getElementById("currentUserName");
    if (currentUserNameEl) {
        currentUserNameEl.textContent = currentUser.name || currentUser.email;
    }

    // ----- Tab Navigation -----
    const tabs = document.querySelectorAll(".tab-btn");
    const pages = document.querySelectorAll(".page");

    tabs.forEach(btn => {
        btn.addEventListener("click", () => {
            tabs.forEach(b => b.classList.remove("active"));
            pages.forEach(p => p.classList.remove("active"));

            btn.classList.add("active");
            const targetId = btn.getAttribute("data-target");
            document.getElementById(targetId).classList.add("active");
        });
    });

    // ----- Logout -----
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            window.location.href = "index.html";
        });
    }

    // ============================================================
    // 1️⃣ MEAL REGISTRATION
    // ============================================================
    const mealRegForm = document.getElementById("mealRegForm");
    const regDateInput = document.getElementById("regDate");
    const regBreakfast = document.getElementById("regBreakfast");
    const regLunch = document.getElementById("regLunch");
    const regDinner = document.getElementById("regDinner");
    const myRegList = document.getElementById("myRegList");

    if (regDateInput) regDateInput.value = getToday();

    function renderMyRegistrations() {
        if (!myRegList) return;
        const regs = getData("mealRegistrations").filter(r => r.email === userEmail);

        myRegList.innerHTML = "";
        regs.slice(-10).reverse().forEach(r => {
            const li = document.createElement("li");
            const mealsSelected = [];
            if (r.meals.breakfast) mealsSelected.push("Breakfast");
            if (r.meals.lunch) mealsSelected.push("Lunch");
            if (r.meals.dinner) mealsSelected.push("Dinner");

            li.textContent = `${r.date}: ${mealsSelected.join(", ") || "No meals selected"}`;
            myRegList.appendChild(li);
        });
    }

    if (mealRegForm) {
        mealRegForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const date = regDateInput.value || getToday();
            const meals = {
                breakfast: regBreakfast.checked,
                lunch: regLunch.checked,
                dinner: regDinner.checked
            };

            if (!meals.breakfast && !meals.lunch && !meals.dinner) {
                alert("Please select at least one meal.");
                return;
            }

            const allRegs = getData("mealRegistrations");

            // If same user & date exists, overwrite
            const existingIndex = allRegs.findIndex(r => r.date === date && r.email === userEmail);
            if (existingIndex !== -1) {
                allRegs[existingIndex].meals = meals;
            } else {
                allRegs.push({
                    date,
                    email: userEmail,
                    meals
                });
            }

            setData("mealRegistrations", allRegs);
            alert("Meal registration saved!");
            renderMyRegistrations();
        });
    }

    renderMyRegistrations();

    // ============================================================
    // 2️⃣ KITCHEN DASHBOARD
    // ============================================================
    const dashDateInput = document.getElementById("dashDate");
    const refreshDashboardBtn = document.getElementById("refreshDashboardBtn");

    const bfCountEl = document.getElementById("bfCount");
    const lnCountEl = document.getElementById("lnCount");
    const dnCountEl = document.getElementById("dnCount");

    const bfSuggestedEl = document.getElementById("bfSuggested");
    const lnSuggestedEl = document.getElementById("lnSuggested");
    const dnSuggestedEl = document.getElementById("dnSuggested");

    if (dashDateInput) dashDateInput.value = getToday();

    // Helper: build map date+meal -> registeredCount
    function buildRegistrationCountMap() {
        const regs = getData("mealRegistrations");
        const map = {}; // key: date_meal, value: count

        regs.forEach(r => {
            ["breakfast", "lunch", "dinner"].forEach(meal => {
                if (r.meals[meal]) {
                    const key = `${r.date}_${meal}`;
                    map[key] = (map[key] || 0) + 1;
                }
            });
        });

        return map;
    }

    // Helper: get average consumption per student for a meal from wastage history
    function getAverageConsumptionPerStudent(mealType) {
        const regMap = buildRegistrationCountMap();
        const wastes = getData("wastageRecords");

        let totalConsumed = 0;
        let totalStudents = 0;

        wastes.forEach(w => {
            if (w.meal === mealType) {
                const key = `${w.date}_${mealType}`;
                const students = regMap[key] || 0;
                if (students > 0) {
                    totalConsumed += Number(w.consumedKg);
                    totalStudents += students;
                }
            }
        });

        if (totalStudents === 0) {
            // Fallback if no data: assume 0.4 kg per student
            return 0.4;
        }
        return totalConsumed / totalStudents;
    }

    function refreshDashboard() {
        if (!dashDateInput) return;
        const date = dashDateInput.value || getToday();
        const regs = getData("mealRegistrations").filter(r => r.date === date);

        let bfCount = 0, lnCount = 0, dnCount = 0;

        regs.forEach(r => {
            if (r.meals.breakfast) bfCount++;
            if (r.meals.lunch) lnCount++;
            if (r.meals.dinner) dnCount++;
        });

        if (bfCountEl) bfCountEl.textContent = bfCount;
        if (lnCountEl) lnCountEl.textContent = lnCount;
        if (dnCountEl) dnCountEl.textContent = dnCount;

        // Suggested quantities based on history
        const bfAvg = getAverageConsumptionPerStudent("breakfast");
        const lnAvg = getAverageConsumptionPerStudent("lunch");
        const dnAvg = getAverageConsumptionPerStudent("dinner");

        if (bfSuggestedEl) bfSuggestedEl.textContent = (bfCount * bfAvg).toFixed(1);
        if (lnSuggestedEl) lnSuggestedEl.textContent = (lnCount * lnAvg).toFixed(1);
        if (dnSuggestedEl) dnSuggestedEl.textContent = (dnCount * dnAvg).toFixed(1);
    }

    if (refreshDashboardBtn) {
        refreshDashboardBtn.addEventListener("click", refreshDashboard);
    }

    refreshDashboard();

    // ============================================================
    // 3️⃣ FOOD WASTAGE ENTRY
    // ============================================================
    const wasteForm = document.getElementById("wasteForm");
    const wasteDateInput = document.getElementById("wasteDate");
    const wasteMealSelect = document.getElementById("wasteMeal");
    const preparedKgInput = document.getElementById("preparedKg");
    const consumedKgInput = document.getElementById("consumedKg");
    const wastedKgEl = document.getElementById("wastedKg");
    const wasteListEl = document.getElementById("wasteList");

    if (wasteDateInput) wasteDateInput.value = getToday();

    function updateWastedKgDisplay() {
        const prepared = Number(preparedKgInput.value || 0);
        const consumed = Number(consumedKgInput.value || 0);
        let wasted = prepared - consumed;
        if (wasted < 0) wasted = 0;
        if (wastedKgEl) wastedKgEl.textContent = wasted.toFixed(1);
    }

    if (preparedKgInput && consumedKgInput) {
        preparedKgInput.addEventListener("input", updateWastedKgDisplay);
        consumedKgInput.addEventListener("input", updateWastedKgDisplay);
    }

    function renderWastageList() {
        if (!wasteListEl) return;
        const wastes = getData("wastageRecords");

        wasteListEl.innerHTML = "";
        wastes.slice(-10).reverse().forEach(w => {
            const li = document.createElement("li");
            li.textContent = `${w.date} - ${w.meal.toUpperCase()}: Prepared ${w.preparedKg} kg, Consumed ${w.consumedKg} kg, Wasted ${w.wastedKg} kg`;
            wasteListEl.appendChild(li);
        });
    }

    if (wasteForm) {
        wasteForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const date = wasteDateInput.value || getToday();
            const meal = wasteMealSelect.value;
            const prepared = Number(preparedKgInput.value || 0);
            const consumed = Number(consumedKgInput.value || 0);

            if (prepared <= 0) {
                alert("Please enter prepared quantity (> 0).");
                return;
            }
            if (consumed < 0 || consumed > prepared) {
                alert("Consumed must be between 0 and prepared quantity.");
                return;
            }

            const wasted = prepared - consumed;

            const wastes = getData("wastageRecords");
            wastes.push({
                date,
                meal,
                preparedKg: prepared.toFixed(1),
                consumedKg: consumed.toFixed(1),
                wastedKg: wasted.toFixed(1)
            });

            setData("wastageRecords", wastes);
            alert("Wastage record saved!");
            updateWastedKgDisplay();
            renderWastageList();
            renderReports();  // refresh analytics
            refreshDashboard(); // improves suggestion accuracy
        });
    }

    renderWastageList();

    // ============================================================
    // 4️⃣ ANALYTICS & REPORTS
    // ============================================================
    const reportTableBody = document.getElementById("reportTableBody");
    const reportBars = document.getElementById("reportBars");

    function renderReports() {
        if (!reportTableBody || !reportBars) return;

        const wastes = getData("wastageRecords");

        const totals = {
            breakfast: { prepared: 0, wasted: 0 },
            lunch: { prepared: 0, wasted: 0 },
            dinner: { prepared: 0, wasted: 0 }
        };

        wastes.forEach(w => {
            totals[w.meal].prepared += Number(w.preparedKg);
            totals[w.meal].wasted += Number(w.wastedKg);
        });

        reportTableBody.innerHTML = "";

        const mealNames = {
            breakfast: "Breakfast",
            lunch: "Lunch",
            dinner: "Dinner"
        };

        Object.keys(totals).forEach(meal => {
            const t = totals[meal];
            const wastePercent = t.prepared > 0 ? (t.wasted / t.prepared) * 100 : 0;

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${mealNames[meal]}</td>
                <td>${t.prepared.toFixed(1)}</td>
                <td>${t.wasted.toFixed(1)}</td>
                <td>${wastePercent.toFixed(1)}%</td>
            `;
            reportTableBody.appendChild(tr);
        });

        // Simple bar visualization
        reportBars.innerHTML = "";
        Object.keys(totals).forEach(meal => {
            const t = totals[meal];
            const prepared = t.prepared;
            const wasted = t.wasted;
            const max = Math.max(prepared, wasted, 1); // avoid 0
            const preparedWidth = (prepared / max) * 100;
            const wastedWidth = (wasted / max) * 100;

            const row = document.createElement("div");
            row.className = "bar-row";

            row.innerHTML = `
                <div class="label"><strong>${mealNames[meal]}</strong> (Prepared vs Wasted)</div>
                <div class="bar-bg">
                    <div class="bar-fill prepared" style="width:${preparedWidth}%;"></div>
                </div>
                <div class="bar-bg" style="margin-top:4px;">
                    <div class="bar-fill wasted" style="width:${wastedWidth}%;"></div>
                </div>
            `;
            reportBars.appendChild(row);
        });
    }

    renderReports();

    // ============================================================
    // 5️⃣ FEEDBACK SYSTEM
    // ============================================================
    const feedbackForm = document.getElementById("feedbackForm");
    const feedbackDateInput = document.getElementById("feedbackDate");
    const feedbackMealSelect = document.getElementById("feedbackMeal");
    const ratingSelect = document.getElementById("rating");
    const skipReasonSelect = document.getElementById("skipReason");
    const feedbackComments = document.getElementById("feedbackComments");
    const feedbackList = document.getElementById("feedbackList");

    if (feedbackDateInput) feedbackDateInput.value = getToday();

    function renderFeedbackList() {
        if (!feedbackList) return;
        const feedbacks = getData("feedbackRecords");

        feedbackList.innerHTML = "";
        feedbacks.slice(-10).reverse().forEach(f => {
            const li = document.createElement("li");
            li.textContent = `${f.date} - ${f.meal.toUpperCase()} | Rating: ${f.rating} | Reason: ${f.skipReason} | ${f.comments || ""}`;
            feedbackList.appendChild(li);
        });
    }

    if (feedbackForm) {
        feedbackForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const date = feedbackDateInput.value || getToday();
            const meal = feedbackMealSelect.value;
            const rating = Number(ratingSelect.value);
            const skipReason = skipReasonSelect.value;
            const comments = feedbackComments.value.trim();

            const feedbacks = getData("feedbackRecords");
            feedbacks.push({
                date,
                meal,
                rating,
                skipReason,
                comments,
                email: userEmail
            });

            setData("feedbackRecords", feedbacks);
            alert("Feedback submitted!");
            feedbackComments.value = "";
            renderFeedbackList();
        });
    }

    renderFeedbackList();
});
