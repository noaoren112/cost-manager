// src/idb.js

const dbName = "costsdb";
const dbVersion = 1;

const DEFAULT_RATES_URL = "/exchange-rates.json";

const DEFAULT_RATES = { "USD": 1, "GBP": 0.79, "EURO": 0.92, "ILS": 3.65 };

function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(dbName, dbVersion);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains("costs")) {
                db.createObjectStore("costs", { keyPath: "id", autoIncrement: true });
            }
        };

        request.onsuccess = (event) => resolve(event.target.result);
        request.onerror = (event) => reject("Error opening DB: " + event.target.error);
    });
}

async function getExchangeRates() {
    const userUrl = localStorage.getItem("currency_url");

    if (userUrl) {
        try {
            const response = await fetch(userUrl);
            if (response.ok) {
                return await response.json();
            }
        } catch (e) {
            console.error("Failed to fetch rates from user URL, trying default");
        }
    }

    try {
        const response = await fetch(DEFAULT_RATES_URL);
        if (response.ok) {
            return await response.json();
        }
    } catch (e) {
        console.error("Failed to fetch from default URL, using fallback rates");
    }

    return DEFAULT_RATES;
}

export const idb = {
    addCost: async (cost) => {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(["costs"], "readwrite");
            const store = transaction.objectStore("costs");

            const item = {
                sum: Number(cost.sum),
                currency: cost.currency,
                category: cost.category,
                description: cost.description,
                created_at: new Date().getTime() // שומרים Timestamp שיהיה קל למיין
            };

            const request = store.add(item);

            request.onsuccess = () => resolve(item);
            request.onerror = () => reject("Error adding cost");
        });
    },

    getReport: async (year, month, targetCurrency = "USD") => {
        const db = await openDB();
        const rates = await getExchangeRates();

        return new Promise((resolve, reject) => {
            const transaction = db.transaction(["costs"], "readonly");
            const store = transaction.objectStore("costs");
            const request = store.getAll();

            request.onsuccess = () => {
                const allCosts = request.result;

                const filteredCosts = allCosts.filter(cost => {
                    const date = new Date(cost.created_at);
                    return date.getFullYear() === year && (date.getMonth() + 1) === month;
                });

                const processedCosts = filteredCosts.map(cost => {
                    return {
                        sum: cost.sum,
                        currency: cost.currency,
                        category: cost.category,
                        description: cost.description,
                        date: new Date(cost.created_at).getDate() // שומרים רק את היום
                    };
                });

                let total = 0;
                filteredCosts.forEach(cost => {
                    const inUSD = cost.sum / rates[cost.currency];
                    const inTarget = inUSD * rates[targetCurrency];
                    total += inTarget;
                });

                resolve({
                    year,
                    month,
                    costs: processedCosts,
                    total: { currency: targetCurrency, total: parseFloat(total.toFixed(2)) }
                });
            };

            request.onerror = () => reject("Error getting report");
        });
    },

    getCostsByCategory: async (year, month, targetCurrency = "USD") => {
        const db = await openDB();
        const rates = await getExchangeRates();

        return new Promise((resolve, reject) => {
            const transaction = db.transaction(["costs"], "readonly");
            const store = transaction.objectStore("costs");
            const request = store.getAll();

            request.onsuccess = () => {
                const allCosts = request.result;

                const filteredCosts = allCosts.filter(cost => {
                    const date = new Date(cost.created_at);
                    return date.getFullYear() === year && (date.getMonth() + 1) === month;
                });

                const categoryTotals = {};
                filteredCosts.forEach(cost => {
                    const inUSD = cost.sum / rates[cost.currency];
                    const inTarget = inUSD * rates[targetCurrency];

                    if (!categoryTotals[cost.category]) {
                        categoryTotals[cost.category] = 0;
                    }
                    categoryTotals[cost.category] += inTarget;
                });

                const result = Object.entries(categoryTotals).map(([category, total]) => ({
                    category,
                    total: parseFloat(total.toFixed(2))
                }));

                resolve({
                    year,
                    month,
                    currency: targetCurrency,
                    data: result
                });
            };

            request.onerror = () => reject("Error getting category data");
        });
    },

    getAnnualReport: async (year, targetCurrency = "USD") => {
        const db = await openDB();
        const rates = await getExchangeRates();

        return new Promise((resolve, reject) => {
            const transaction = db.transaction(["costs"], "readonly");
            const store = transaction.objectStore("costs");
            const request = store.getAll();

            request.onsuccess = () => {
                const allCosts = request.result;

                const filteredCosts = allCosts.filter(cost => {
                    const date = new Date(cost.created_at);
                    return date.getFullYear() === year;
                });

                const monthlyTotals = {};
                const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                                    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                monthNames.forEach((name, index) => {
                    monthlyTotals[index + 1] = { month: name, total: 0 };
                });

                filteredCosts.forEach(cost => {
                    const date = new Date(cost.created_at);
                    const month = date.getMonth() + 1;

                    const inUSD = cost.sum / rates[cost.currency];
                    const inTarget = inUSD * rates[targetCurrency];
                    
                    monthlyTotals[month].total += inTarget;
                });

                const result = Object.values(monthlyTotals).map(item => ({
                    ...item,
                    total: parseFloat(item.total.toFixed(2))
                }));

                resolve({
                    year,
                    currency: targetCurrency,
                    data: result
                });
            };

            request.onerror = () => reject("Error getting annual data");
        });
    }
};