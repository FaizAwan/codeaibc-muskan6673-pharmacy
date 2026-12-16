/* sample-data.js — realistic demo rows. Labelled as demo data; amounts in PKR. */

function seedDatabase() {
  const today = new Date();
  const iso = (offsetDays) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  };
  let n = 0;
  const id = () => ++n;

  return {
    categories: [
      { id: id(), name: "Tablets", description: "Oral tablets and caplets" },
      { id: id(), name: "Syrups", description: "Liquid oral preparations" },
      { id: id(), name: "Injectables", description: "Vials and ampoules" },
      { id: id(), name: "Topicals", description: "Creams, ointments and gels" }
    ],
    generics: [
      { id: id(), name: "Paracetamol", description: "Pain and fever relief" },
      { id: id(), name: "Amoxicillin", description: "Penicillin antibiotic" },
      { id: id(), name: "Metformin", description: "Type 2 diabetes medicine" },
      { id: id(), name: "Omeprazole", description: "Stomach acid reducer" }
    ],
    manufacturers: [
      { id: id(), name: "GSK Pakistan", contact: "Asad Khan", phone: "021-35012345" },
      { id: id(), name: "Abbott Pakistan", contact: "Sana Mir", phone: "021-38201122" },
      { id: id(), name: "Getz Pharma", contact: "Imran Sheikh", phone: "021-34532000" }
    ],
    suppliers: [
      { id: id(), name: "Karachi Med Supply", contact: "Rafiq Ahmed", phone: "0300-1234567", address: "Bolea Road, Karachi" },
      { id: id(), name: "Lahore Pharma Traders", contact: "Nasir Ali", phone: "0321-7654321", address: "Hall Road, Lahore" }
    ],
    racks: [
      { id: id(), code: "A1", location: "Front shelf, left", capacity: 200 },
      { id: id(), code: "A2", location: "Front shelf, right", capacity: 200 },
      { id: id(), code: "B1", location: "Cold cabinet", capacity: 80 }
    ],
    medicines: [
      { id: id(), name: "Panadol 500mg", category: "Tablets", generic: "Paracetamol", manufacturer: "GSK Pakistan", unit: "Strip of 10", purchasePrice: 28, salePrice: 35, minStock: 20 },
      { id: id(), name: "Augmentin 625mg", category: "Tablets", generic: "Amoxicillin", manufacturer: "GSK Pakistan", unit: "Strip of 6", purchasePrice: 180, salePrice: 210, minStock: 10 },
      { id: id(), name: "Glucophage 500mg", category: "Tablets", generic: "Metformin", manufacturer: "Abbott Pakistan", unit: "Strip of 20", purchasePrice: 95, salePrice: 115, minStock: 15 },
      { id: id(), name: "Risek 20mg", category: "Tablets", generic: "Omeprazole", manufacturer: "Getz Pharma", unit: "Strip of 14", purchasePrice: 130, salePrice: 155, minStock: 10 },
      { id: id(), name: "Calpol Syrup 120ml", category: "Syrups", generic: "Paracetamol", manufacturer: "GSK Pakistan", unit: "Bottle", purchasePrice: 90, salePrice: 110, minStock: 12 }
    ],
    purchaseOrders: [
      { id: id(), supplier: "Karachi Med Supply", date: iso(-10), status: "Received", total: 48000, notes: "Monthly restock" },
      { id: id(), supplier: "Lahore Pharma Traders", date: iso(-3), status: "Ordered", total: 22000, notes: "Antibiotics" }
    ],
    stockIn: [
      { id: id(), date: iso(-10), medicine: "Panadol 500mg", batchNo: "PND-2401", expiry: iso(300), qty: 100, supplier: "Karachi Med Supply", cost: 2800, status: "Active" },
      { id: id(), date: iso(-10), medicine: "Augmentin 625mg", batchNo: "AUG-2402", expiry: iso(15), qty: 20, supplier: "Karachi Med Supply", cost: 3600, status: "Active" },
      { id: id(), date: iso(-8), medicine: "Glucophage 500mg", batchNo: "GLU-2403", expiry: iso(-5), qty: 15, supplier: "Lahore Pharma Traders", cost: 1425, status: "Active" }
    ],
    batches: [
      { id: id(), medicine: "Panadol 500mg", batchNo: "PND-2401", expiry: iso(300), qty: 82, rack: "A1" },
      { id: id(), medicine: "Augmentin 625mg", batchNo: "AUG-2402", expiry: iso(15), qty: 20, rack: "A2" },
      { id: id(), medicine: "Glucophage 500mg", batchNo: "GLU-2403", expiry: iso(-5), qty: 15, rack: "A1" },
      { id: id(), medicine: "Risek 20mg", batchNo: "RSK-2404", expiry: iso(200), qty: 30, rack: "A2" },
      { id: id(), medicine: "Calpol Syrup 120ml", batchNo: "CLP-2405", expiry: iso(45), qty: 12, rack: "B1" }
    ],
    customers: [
      { id: id(), name: "Bilal Hussain", phone: "0333-1112223", address: "Gulshan-e-Iqbal, Karachi", openingBalance: 1500 },
      { id: id(), name: "Ayesha Siddiqui", phone: "0345-5556667", address: "DHA, Karachi", openingBalance: 0 }
    ],
    prescriptions: [
      { id: id(), date: iso(-2), customer: "Bilal Hussain", doctor: "Dr. Farah Malik", notes: "Take after meals, 5 days course" }
    ],
    sales: [
      { id: id(), date: iso(-1), invoiceNo: "INV-1001", customer: "Walk-in customer", medicine: "Panadol 500mg", batchNo: "PND-2401", qty: 8, unitPrice: 35, payment: "Cash", status: "Active" },
      { id: id(), date: iso(-1), invoiceNo: "INV-1002", customer: "Bilal Hussain", medicine: "Calpol Syrup 120ml", batchNo: "CLP-2405", qty: 1, unitPrice: 110, payment: "Credit", status: "Active" },
      { id: id(), date: iso(0), invoiceNo: "INV-1003", customer: "Walk-in customer", medicine: "Risek 20mg", batchNo: "RSK-2404", qty: 2, unitPrice: 155, payment: "Cash", status: "Active" }
    ],
    salesReturns: [
      { id: id(), date: iso(0), saleInvoice: "INV-1002", medicine: "Calpol Syrup 120ml", qty: 1, reason: "Wrong flavour requested", status: "Active" }
    ],
    purchaseReturns: [
      { id: id(), date: iso(-6), supplier: "Lahore Pharma Traders", medicine: "Glucophage 500mg", qty: 5, reason: "Damaged strips on arrival", status: "Active" }
    ],
    credit: [
      { id: id(), date: iso(-1), customer: "Bilal Hussain", type: "Given", amount: 110, notes: "Calpol on udhaar", status: "Active" },
      { id: id(), date: iso(0), customer: "Bilal Hussain", type: "Received", amount: 500, notes: "Partial repayment", status: "Active" }
    ],
    expenses: [
      { id: id(), date: iso(0), category: "Electricity", amount: 4500, notes: "K-Electric bill", status: "Active" },
      { id: id(), date: iso(0), category: "Transport", amount: 800, notes: "Delivery van fuel", status: "Active" }
    ],
    cashClosing: [
      { id: id(), date: iso(0), openingCash: 5000, cashSales: 665, expenses: 5300, counted: 400, difference: -4235, notes: "Short day, recount tomorrow", status: "Active" }
    ],
    users: [
      { id: id(), name: "Ahmed Raza", username: "ahmed", role: "Owner", active: true },
      { id: id(), name: "Usman Tariq", username: "usman", role: "Salesman", active: true }
    ],
    branches: [
      { id: id(), name: "Main branch", city: "Karachi", phone: "021-34011223" },
      { id: id(), name: "Satellite branch", city: "Hyderabad", phone: "022-3861122" }
    ],
    settings: [
      { id: 1, storeName: "Al-Shifa Medical Store", address: "Shop 12, Tariq Road, Karachi", currency: "PKR", taxPercent: 0 }
    ],
    notifications: [
      { id: id(), title: "Batch expiring soon", message: "Augmentin 625mg batch AUG-2402 expires in 15 days.", type: "Warning", read: false }
    ],
    audit: [
      { id: id(), date: iso(0) + " 09:00:00", user: "Ahmed Raza", action: "seed", detail: "Demo data loaded" }
    ],
    contactMessages: [
      { id: id(), name: "Kamran Yousuf", email: "kamran@example.com", message: "Interested in the pharmacy plan for two branches.", date: iso(-1) }
    ],
    tenants: [
      { id: id(), name: "Al-Shifa Medical Store", owner: "Ahmed Raza", plan: "Pharmacy plan", status: "Active" },
      { id: id(), name: "Noor Pharmacy", owner: "Hina Javed", plan: "Pharmacy plan", status: "Trial" }
    ],
    plans: [
      { id: id(), name: "Pharmacy plan", price: 6000, interval: "Monthly", features: "All 28 modules, users, branches, reports" }
    ],
    subscriptions: [
      { id: id(), tenant: "Al-Shifa Medical Store", plan: "Pharmacy plan", start: iso(-30), end: iso(330), status: "Active" }
    ],
    subscriptionPayments: [
      { id: id(), date: iso(-30), tenant: "Al-Shifa Medical Store", amount: 6000, method: "Bank transfer", status: "Active" }
    ]
  };
}