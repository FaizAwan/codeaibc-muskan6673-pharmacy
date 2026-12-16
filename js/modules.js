/* modules.js — one config per module. The generic engine in crud.js renders
   every screen from these definitions, so adding a module means adding a block here.
   field types: text, number, date, textarea, select (options), ref (options from another module's rows) */

const MODULES = [
  {
    key: "medicines", title: "Medicines", group: "Catalogue",
    fields: [
      { name: "name", label: "Medicine name", type: "text", required: true, list: true },
      { name: "category", label: "Category", type: "ref", ref: "categories", required: true, list: true, filter: true },
      { name: "generic", label: "Generic name", type: "ref", ref: "generics", required: true, list: true },
      { name: "manufacturer", label: "Manufacturer", type: "ref", ref: "manufacturers", required: true, list: true },
      { name: "unit", label: "Pack unit", type: "text", required: true },
      { name: "purchasePrice", label: "Purchase price (PKR)", type: "number", required: true, min: 0 },
      { name: "salePrice", label: "Sale price (PKR)", type: "number", required: true, min: 0, list: true },
      { name: "minStock", label: "Minimum stock alert", type: "number", required: true, min: 0 }
    ]
  },
  { key: "categories", title: "Categories", group: "Catalogue",
    fields: [
      { name: "name", label: "Category name", type: "text", required: true, list: true },
      { name: "description", label: "Description", type: "text", list: true }
    ] },
  { key: "generics", title: "Generic names", group: "Catalogue",
    fields: [
      { name: "name", label: "Generic name", type: "text", required: true, list: true },
      { name: "description", label: "Description", type: "text", list: true }
    ] },
  { key: "manufacturers", title: "Manufacturers", group: "Catalogue",
    fields: [
      { name: "name", label: "Manufacturer", type: "text", required: true, list: true },
      { name: "contact", label: "Contact person", type: "text", list: true },
      { name: "phone", label: "Phone", type: "text" }
    ] },
  { key: "suppliers", title: "Suppliers", group: "Catalogue",
    fields: [
      { name: "name", label: "Supplier", type: "text", required: true, list: true },
      { name: "contact", label: "Contact person", type: "text", list: true },
      { name: "phone", label: "Phone", type: "text", list: true },
      { name: "address", label: "Address", type: "text" }
    ] },
  { key: "racks", title: "Racks", group: "Catalogue",
    fields: [
      { name: "code", label: "Rack code", type: "text", required: true, list: true },
      { name: "location", label: "Location", type: "text", required: true, list: true },
      { name: "capacity", label: "Capacity (units)", type: "number", min: 0, list: true }
    ] },

  { key: "purchaseOrders", title: "Purchase orders", group: "Inventory",
    fields: [
      { name: "supplier", label: "Supplier", type: "ref", ref: "suppliers", required: true, list: true, filter: true },
      { name: "date", label: "Order date", type: "date", required: true, list: true },
      { name: "status", label: "Status", type: "select", options: ["Ordered", "Received", "Cancelled"], list: true, filter: true },
      { name: "total", label: "Order total (PKR)", type: "number", required: true, min: 0, list: true },
      { name: "notes", label: "Notes", type: "text" }
    ] },
  { key: "stockIn", title: "Stock in", group: "Inventory", noDelete: true,
    fields: [
      { name: "date", label: "Received date", type: "date", required: true, list: true },
      { name: "medicine", label: "Medicine", type: "ref", ref: "medicines", required: true, list: true, filter: true },
      { name: "batchNo", label: "Batch number", type: "text", required: true, list: true },
      { name: "expiry", label: "Expiry date", type: "date", required: true, list: true },
      { name: "qty", label: "Quantity received", type: "number", required: true, min: 1, list: true },
      { name: "supplier", label: "Supplier", type: "ref", ref: "suppliers", required: true },
      { name: "cost", label: "Total cost (PKR)", type: "number", required: true, min: 0, list: true },
      { name: "status", label: "Status", type: "select", options: ["Active"], list: true }
    ] },
  { key: "batches", title: "Batches and expiry", group: "Inventory", expiryFlag: true,
    fields: [
      { name: "medicine", label: "Medicine", type: "ref", ref: "medicines", required: true, list: true, filter: true },
      { name: "batchNo", label: "Batch number", type: "text", required: true, list: true },
      { name: "expiry", label: "Expiry date", type: "date", required: true, list: true },
      { name: "qty", label: "Quantity in stock", type: "number", required: true, min: 0, list: true },
      { name: "rack", label: "Rack", type: "ref", ref: "racks", required: true, list: true }
    ] },

  { key: "sales", title: "Sales", group: "Sales and customers", noDelete: true,
    stockEffect: "out",
    fields: [
      { name: "date", label: "Sale date", type: "date", required: true, list: true },
      { name: "invoiceNo", label: "Invoice number", type: "text", required: true, list: true },
      { name: "customer", label: "Customer", type: "ref", ref: "customers", required: true, list: true, filter: true },
      { name: "medicine", label: "Medicine", type: "ref", ref: "medicines", required: true, list: true },
      { name: "batchNo", label: "Batch number", type: "text", required: true },
      { name: "qty", label: "Quantity", type: "number", required: true, min: 1, list: true },
      { name: "unitPrice", label: "Unit price (PKR)", type: "number", required: true, min: 0, list: true },
      { name: "payment", label: "Payment", type: "select", options: ["Cash", "Credit"], list: true, filter: true },
      { name: "status", label: "Status", type: "select", options: ["Active"], list: true }
    ] },
  { key: "salesReturns", title: "Sales returns", group: "Sales and customers", noDelete: true, stockEffect: "in",
    fields: [
      { name: "date", label: "Return date", type: "date", required: true, list: true },
      { name: "saleInvoice", label: "Original invoice", type: "text", required: true, list: true },
      { name: "medicine", label: "Medicine", type: "ref", ref: "medicines", required: true, list: true },
      { name: "qty", label: "Quantity returned", type: "number", required: true, min: 1, list: true },
      { name: "reason", label: "Reason", type: "text", required: true, list: true },
      { name: "status", label: "Status", type: "select", options: ["Active"], list: true }
    ] },
  { key: "purchaseReturns", title: "Purchase returns", group: "Sales and customers", noDelete: true, stockEffect: "out",
    fields: [
      { name: "date", label: "Return date", type: "date", required: true, list: true },
      { name: "supplier", label: "Supplier", type: "ref", ref: "suppliers", required: true, list: true },
      { name: "medicine", label: "Medicine", type: "ref", ref: "medicines", required: true, list: true },
      { name: "qty", label: "Quantity returned", type: "number", required: true, min: 1, list: true },
      { name: "reason", label: "Reason", type: "text", required: true, list: true },
      { name: "status", label: "Status", type: "select", options: ["Active"], list: true }
    ] },
  { key: "customers", title: "Customers", group: "Sales and customers",
    fields: [
      { name: "name", label: "Customer name", type: "text", required: true, list: true },
      { name: "phone", label: "Phone", type: "text", list: true },
      { name: "address", label: "Address", type: "text" },
      { name: "openingBalance", label: "Opening udhaar (PKR)", type: "number", min: 0, list: true }
    ] },
  { key: "prescriptions", title: "Prescriptions", group: "Sales and customers",
    fields: [
      { name: "date", label: "Date", type: "date", required: true, list: true },
      { name: "customer", label: "Customer", type: "ref", ref: "customers", required: true, list: true },
      { name: "doctor", label: "Doctor", type: "text", list: true },
      { name: "notes", label: "Instructions", type: "textarea" }
    ] },

  { key: "credit", title: "Credit (udhaar) ledger", group: "Money", noDelete: true,
    fields: [
      { name: "date", label: "Date", type: "date", required: true, list: true },
      { name: "customer", label: "Customer", type: "ref", ref: "customers", required: true, list: true, filter: true },
      { name: "type", label: "Entry type", type: "select", options: ["Given", "Received"], required: true, list: true, filter: true },
      { name: "amount", label: "Amount (PKR)", type: "number", required: true, min: 0, list: true },
      { name: "notes", label: "Notes", type: "text" },
      { name: "status", label: "Status", type: "select", options: ["Active"], list: true }
    ] },
  { key: "expenses", title: "Expenses", group: "Money", noDelete: true,
    fields: [
      { name: "date", label: "Date", type: "date", required: true, list: true },
      { name: "category", label: "Category", type: "select", options: ["Electricity", "Rent", "Salaries", "Transport", "Other"], required: true, list: true, filter: true },
      { name: "amount", label: "Amount (PKR)", type: "number", required: true, min: 0, list: true },
      { name: "notes", label: "Notes", type: "text", list: true },
      { name: "status", label: "Status", type: "select", options: ["Active"], list: true }
    ] },
  { key: "cashClosing", title: "Cash closing", group: "Money", noDelete: true,
    fields: [
      { name: "date", label: "Closing date", type: "date", required: true, list: true },
      { name: "openingCash", label: "Opening cash (PKR)", type: "number", required: true, min: 0, list: true },
      { name: "cashSales", label: "Cash sales (PKR)", type: "number", required: true, min: 0, list: true },
      { name: "expenses", label: "Expenses paid (PKR)", type: "number", required: true, min: 0, list: true },
      { name: "counted", label: "Counted cash (PKR)", type: "number", required: true, min: 0, list: true },
      { name: "notes", label: "Notes", type: "text" },
      { name: "status", label: "Status", type: "select", options: ["Active"], list: true }
    ] },

  { key: "users", title: "Users and roles", group: "Organisation", ownerOnly: true,
    fields: [
      { name: "name", label: "Full name", type: "text", required: true, list: true },
      { name: "username", label: "Username", type: "text", required: true, list: true },
      { name: "role", label: "Role", type: "select", options: ["Owner", "Salesman", "Pharmacist"], required: true, list: true, filter: true },
      { name: "active", label: "Active", type: "select", options: ["Yes", "No"], list: true }
    ] },
  { key: "branches", title: "Branches", group: "Organisation", ownerOnly: true,
    fields: [
      { name: "name", label: "Branch name", type: "text", required: true, list: true },
      { name: "city", label: "City", type: "text", required: true, list: true },
      { name: "phone", label: "Phone", type: "text", list: true }
    ] },
  { key: "notifications", title: "Notifications", group: "Organisation",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, list: true },
      { name: "message", label: "Message", type: "text", required: true, list: true },
      { name: "type", label: "Type", type: "select", options: ["Info", "Warning", "Alert"], list: true, filter: true },
      { name: "read", label: "Read", type: "select", options: ["No", "Yes"], list: true }
    ] },
  { key: "audit", title: "Audit log", group: "Organisation", readonly: true, ownerOnly: true,
    fields: [
      { name: "date", label: "Time", type: "text", list: true },
      { name: "user", label: "User", type: "text", list: true },
      { name: "action", label: "Action", type: "text", list: true, filter: true },
      { name: "detail", label: "Detail", type: "text", list: true }
    ] },
  { key: "contactMessages", title: "Contact messages", group: "Organisation",
    fields: [
      { name: "name", label: "Sender name", type: "text", required: true, list: true },
      { name: "email", label: "Email", type: "text", required: true, list: true },
      { name: "message", label: "Message", type: "textarea", required: true, list: true },
      { name: "date", label: "Date", type: "date", list: true }
    ] },

  { key: "tenants", title: "Tenants", group: "SaaS", superOnly: true,
    fields: [
      { name: "name", label: "Store name", type: "text", required: true, list: true },
      { name: "owner", label: "Owner", type: "text", required: true, list: true },
      { name: "plan", label: "Plan", type: "ref", ref: "plans", list: true },
      { name: "status", label: "Status", type: "select", options: ["Active", "Trial", "Suspended"], list: true, filter: true }
    ] },
  { key: "plans", title: "Plans", group: "SaaS", superOnly: true,
    fields: [
      { name: "name", label: "Plan name", type: "text", required: true, list: true },
      { name: "price", label: "Price (PKR)", type: "number", required: true, min: 0, list: true },
      { name: "interval", label: "Billing interval", type: "select", options: ["Monthly", "Yearly"], list: true },
      { name: "features", label: "Features", type: "text", list: true }
    ] },
  { key: "subscriptions", title: "Subscriptions", group: "SaaS", superOnly: true, noDelete: true,
    fields: [
      { name: "tenant", label: "Tenant", type: "ref", ref: "tenants", required: true, list: true, filter: true },
      { name: "plan", label: "Plan", type: "ref", ref: "plans", required: true, list: true },
      { name: "start", label: "Start date", type: "date", required: true, list: true },
      { name: "end", label: "End date", type: "date", required: true, list: true },
      { name: "status", label: "Status", type: "select", options: ["Active", "Expired", "Cancelled"], list: true },
      { name: "reverseReason", label: "Reverse reason", type: "text" }
    ] },
  { key: "subscriptionPayments", title: "Subscription payments", group: "SaaS", superOnly: true, noDelete: true,
    fields: [
      { name: "date", label: "Payment date", type: "date", required: true, list: true },
      { name: "tenant", label: "Tenant", type: "ref", ref: "tenants", required: true, list: true, filter: true },
      { name: "amount", label: "Amount (PKR)", type: "number", required: true, min: 0, list: true },
      { name: "method", label: "Method", type: "select", options: ["Bank transfer", "Cash", "Card"], list: true },
      { name: "status", label: "Status", type: "select", options: ["Active"], list: true }
    ] }
];

function moduleByKey(key) {
  return MODULES.find((m) => m.key === key) || null;
}