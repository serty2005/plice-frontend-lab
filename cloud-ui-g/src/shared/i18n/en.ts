import { analyticsWorkspaceEn } from './analyticsWorkspace.en';
export const en = {
  analyticsWorkspace: analyticsWorkspaceEn,
  finance: {
    allEntities: 'All legal entities',
    selectCurrency: 'Select currency',
    currencyChanged: 'Currency changed. Enter the amount again.',
    createRequirements: 'To create an expense, select an active legal entity and currency.',
    linkInactive: "Inactive link",
    unlinked: "Unlinked",
    entityBindingRequired: "To create an expense, select this legal entity in a restaurant with a valid currency profile.",
    delete: "Delete draft",
    deleteBody: "The draft will be canceled. History is retained and no financial entries are created.",
    canceled: "Canceled",
    computedAt: "Snapshot calculated",
    lastReceivedAt: "Last data received",
    uncategorized: "Uncategorised",

    errors: {"catalogTooLarge": "The legal entity catalog is too large to load completely. Contact an administrator.", "stateConflict": "The document state changed. Refresh it before continuing.", "paymentsActive": "Reverse this expense’s active payments first.", "periodClosed": "The financial period is closed. Select an allowed accounting date."},
  "title": "Expenses",
  "legalEntities": "Legal entities",
  "expenses": "Expenses",
  "categories": "Expense categories",
  "accounts": "Money accounts",
  "report": "Expense report",
  "create": "Create",
  "save": "Save",
  "edit": "Edit",
  "archive": "Archive",
  "archiveBody": "Archiving retains documents and history.",
  "active": "Active",
  "archived": "Archived",
  "empty": "No records",
  "selectEntity": "Select a legal entity",
  "entity": "Legal entity",
  "name": "Name",
  "legalName": "Legal name",
  "country": "Country (ISO)",
  "email": "Email",
  "address": "Address",
  "phone": "Phone",
  "taxKind": "Tax identifier type",
  "taxValue": "NPWP / tax ID",
  "restaurants": "Restaurant links",
  "restaurant": "Restaurant",
  "linkFrom": "Valid from",
  "linkTo": "Valid until (exclusive)",
  "linkAdd": "Link restaurant",
  "linkClose": "Unlink",
  "code": "Code",
  "group": "P&L group",
  "kind": "Account type",
  "currency": "Currency",
  "description": "Description",
  "reference": "External reference / document number",
  "externalReference": "External reference",
  "bank": "Bank",
  "safe": "Safe",
  "amount": "Amount",
  "recognitionDate": "Accrual date",
  "serviceFrom": "Service period from",
  "serviceTo": "Service period to",
  "optionalRestaurant": "Restaurant · optional label",
  "general": "General legal entity expense",
  "contextRequired": "Select an accessible restaurant to work with expenses.",
  "approve": "Approve",
  "post": "Post",
  "reverse": "Reverse",
  "pay": "Record payment",
  "payments": "Payments",
  "paymentDate": "Payment date",
  "accountingDate": "Accounting date",
  "reason": "Reason",
  "reversePayment": "Reverse payment",
  "paymentNote": "Recording a payment reduces the liability without creating another expense.",
  "accrued": "Accrued",
  "paid": "Paid",
  "outstanding": "Outstanding",
  "reversed": "Reversed",
  "draft": "Draft",
  "approved": "Approved",
  "posted": "Posted",
  "status": "Status",
  "back": "Back to expenses",
  "details": "Expense document",
  "manualOnly": "Only registered manual expenses are included. This is not the organisation’s complete profit.",
  "asOf": "Payments as of",
  "dateFrom": "Business date from",
  "dateTo": "Business date to",
  "dateRangeInvalid": "Check the business date range.",
  "invalidAmount": "Enter a positive amount using the selected currency precision.",
  "all": "All",
  "next": "Next",
  "previous": "Previous",
  "refresh": "Refresh",
  "sales": "Sales",
  "checks": "Checks",
  "average": "Average check",
  "grossSales": "Gross sales",
  "trend": "Sales trend",
  "salesMix": "Sales mix",
  "openReport": "Detailed report",
  "sourceCoverage": "Snapshot of events accepted by Cloud. Coverage of all Edge sources is not confirmed.",
  "profileIncomplete": "Some data uses the current currency profile or has missing source information.",
  "categoryCurrent": "Classification uses the current category directory.",
  "noProfit": "Confirmed profit requires verified cost of goods and expense coverage.",
  "correction": "Correction document",
  "unknown": "Unavailable",
  "permissions": {
    "delete": "Delete expense drafts",
    "entitiesView": "View legal entities",
    "entitiesManage": "Manage legal entities",
    "view": "View expenses",
    "manage": "Manage expense categories",
    "capture": "Capture expenses",
    "approve": "Approve expenses",
    "post": "Post expenses",
    "pay": "Record payments",
    "reverse": "Reverse financial documents"
  },
  "groups": {
    "operating": "Operating expenses",
    "depreciation": "Depreciation",
    "interest": "Interest",
    "income_tax": "Income tax",
    "other": "Other"
  }
},
  platformAccess: {
  "title": "Platform access",
  "claim": {
    "title": "Link your platform account",
    "description": "Confirm that your platform account belongs to the employee signed in below. Future platform sign-ins use this employee’s Cloud permissions.",
    "loginDescription": "Sign in with your individual Cloud employee credentials to link this platform account, or ask a Cloud administrator to approve access.",
    "employee": "Signed-in employee",
    "invalid": "The request is missing or invalid. Open Cloud again from the platform.",
    "submit": "Link to this employee",
    "submitting": "Linking…",
    "cancel": "Continue without linking",
    "retryHint": "The outcome must be checked by Cloud. Open Cloud again from the platform before another attempt."
  },
  "admin": {
    "description": "Platform accounts receive access only through an explicit link to an existing Cloud employee.",
    "reload": "Refresh access",
    "pendingTitle": "Pending access requests",
    "pendingDescription": "Choose an employee explicitly. Matching email addresses do not grant access.",
    "pendingEmpty": "No pending requests",
    "pendingEmptyDescription": "New accounts appear after opening Cloud from the platform.",
    "principalUnnamed": "Unnamed platform account",
    "emailUnavailable": "Email unavailable",
    "expires": "Expires",
    "employee": "Cloud employee",
    "selectEmployee": "Select an employee",
    "approve": "Approve access",
    "reject": "Reject request",
    "linksTitle": "Active employee links",
    "linksDescription": "Cloud permissions come from each linked employee’s role.",
    "linksEmpty": "No active links",
    "linksEmptyDescription": "An approved request appears here.",
    "employeeUnavailable": "Employee unavailable",
    "reset": "Remove link",
    "confirm": "Confirm",
    "confirmApprove": "Confirm access using the rights of this employee:",
    "confirmRevoke": "Confirm removal of this access request or link. The next platform sign-in will require approval again.",
    "unknownOutcome": "The command outcome is uncertain. Refresh access before sending another command."
  }
},
  sectionPrinters: {
    title: 'Printer',
    edgeOnly: 'Configured on Edge. This shows the latest synchronized setting.',
    empty: 'No printer assignment has been received from Edge yet.',
    inactive: 'inactive',
    synced: 'Last synchronized',
  },
  providerCommission: {
  "refresh": "Refresh commissions",
  "title": "Provider commission",
  "help": "Commission covers the original order, including transferred guests. A verified provider document takes precedence over the estimate. Guest total, tax and other extracted fees remain unchanged.",
  "unavailable": "Commission pricing is not configured for this order.",
  "guest_total_minor": "Guest total",
  "estimated_provider_commission_minor": "Estimate",
  "provider_commission_minor": "Effective commission",
  "net_after_extraction_minor": "Net after extraction",
  "confirmed": "Document verified by staff",
  "estimate": "Estimate — not confirmed",
  "provider": "Commission provider",
  "merchant": "Restaurant merchant account",
  "document": "Document / line reference",
  "amount": "Final commission",
  "occurred": "Provider confirmation date",
  "reason": "Verification reason",
  "confirm": "Confirm commission from document",
  "order": "Original order",
  "currency": "Currency",
  "source": "Provenance",
  "empty": "No orders with commission.",
  "previous": "Previous",
  "next": "Next",
  "reportHelp": "One row covers the original order and its transferred guests. Commission does not create a sale or payment."
},
  settlementReport: {
  "title": "Sales and settlements",
  "description": "Each check counts as one sale. Money movements are shown separately by business date. External payments do not enter the cash drawer.",
  "from": "Business date from",
  "to": "Business date to",
  "refresh": "Refresh",
  "invalidRange": "Choose a date range of no more than 366 days.",
  "loading": "Loading settlements…",
  "error": "Could not load settlements. Try again.",
  "sales": "Sales by check",
  "checks": "checks",
  "pending": "Pending full refunds now",
  "empty": "No money movements in the selected period.",
  "currency": "Currency",
  "channel": "Channel",
  "method": "Method",
  "captured": "Captured",
  "refunded": "Refunded",
  "voided": "Voided",
  "net": "Net money",
  "external": "External payments",
  "restaurant": "Restaurant",
  "cashScope": "Select all cash registers to view restaurant settlements.",
  "archive": "Cloud shows received data for the period available in the event archive."
},
  "app": {
    "title": "Plice Cloud",
    "subtitle": "Management Suite",
    "environment": "Environment",
    "apiBase": "API base",
    "status": "Connection status",
    "footerInitials": "CM",
    "operatorName": "Cloud manager",
    "syncActive": "Sync active"
  },
  "profile": {
    "menu": "User profile",
    "openMenu": "Open profile menu",
    "closeMenu": "Close profile menu",
    "userName": "Cloud manager",
    "rolePlaceholder": "Cloud UI operator",
    "language": "Interface language",
    "localeSaved": "Language saved locally",
    "logout": "Log out",
    "locales": {
      "en": "English",
      "ru": "Russian",
      "id": "Bahasa Indonesia"
    }
  },
  "auth": {
    "loading": "Checking session…",
    "title": "Cloud UI sign in",
    "subtitle": "Use your individual employee credentials.",
    "login": "Login",
    "password": "Password",
    "submit": "Sign in",
    "submitting": "Signing in…",
    "invalidCredentials": "Unable to sign in. Check your credentials.",
    "changeTitle": "Change password",
    "changeBody": "You must change the initial password before continuing.",
    "currentPassword": "Current password",
    "newPassword": "New password",
    "changeSubmit": "Save password",
    "passwordChangeError": "Unable to change password. Check the entered data."
  },
  "status": {
    "loading": "Checking route availability",
    "ready": "Route available",
    "blocked": "Route unavailable"
  },
  "timezoneCatalog": {
    "dst": "daylight saving",
    "aliases": "Also: {names}",
    "outside": "not in directory",
    "outsideHint": "The saved zone is not in the directory. It keeps working; to change it, pick a zone from the list.",
    "storedAs": "Saved as {name}",
    "placeholder": "Find a timezone",
    "loadFailed": "Unable to load the timezone directory"
  },
  "entityLookup": {
    "open": "Open list", "create": "Create new entity", "details": "Open selected entity details",
    "clear": "Clear value", "search": "Search", "loading": "Loading…", "empty": "Nothing found",
    "error": "Unable to load options", "featured": "Featured options", "results": "Results",
    "selected": "Selected value", "unavailable": "Unavailable option"
  },
  "nav": {
    "deliveryServer": "Delivery: server settings",
    "main": "Main",
    "dashboard": "Sales analytics",
    "configuration": "Configuration",
    "references": "References",
    "restaurants": "Restaurants",
    "restaurantDirectory": "Restaurant management",
    "edgeSync": "POS sync",
    "catalog": "Catalog",
    "licenses": "Licenses",
    "paymentMethods": "Payment methods",
    "units": "Units",
    "modifiers": "Modifiers",
    "integrations": "Delivery integrations",
    "pricingTaxes": "Pricing and taxes",
    "discountsTaxes": "Discounts and taxes",
    "staffPermissions": "Staff and access",
    "floor": "Floor plans",
    "publications": "Distributions",
    "inventory": "Inventory",
    "inventoryGroup": "Inventory",
    "suppliers": "Suppliers",
    "reports": "Reports",
    "printers": "Printers",
    "receiptTemplates": "Receipt templates",
    "telegram": "Telegram reports",
    "diagnosticsGroup": "Diagnostics",
    "diagnostics": "Diagnostics",
    "locked": "locked",
    "lockedHint": "Select a restaurant in the selector above to open this section.",
    "openMenu": "Open menu",
    "closeMenu": "Close menu",
    "mobileHint": "System management"
  },
  "dashboard": {
    "title": "Cloud dashboard",
    "pageTitle": "Sales analytics",
    "pageDescription": "The dashboard shows only enabled reporting blocks for the ticket-sales scenario.",
    "scopedDescription": "Sales for the selected restaurant in the specified business-date range.",
    "multiRestaurantTitle": "Sales by restaurant",
    "multiRestaurantDescription": "Each restaurant is shown separately; amounts in different currencies are never combined.",
    "multiRestaurantEmpty": "There are no restaurants available for sales analytics.",
    "selectedRestaurant": "Selected restaurant",
    "readinessTitle": "Launch readiness",
    "readinessDescription": "Restaurant launch readiness checklist. Click a card to open the matching settings section.",
    "kpis": {
      "salesOverviewTitle": "Sales KPI",
      "salesOverviewValue": "planned next",
      "salesOverviewBody": "The KPI widget is no longer used on the main dashboard.",
      "restaurantScopeTitle": "Restaurant scope",
      "restaurantSelected": "selected",
      "restaurantRequired": "selection required",
      "restaurantScopeBody": "Restaurant-scoped blocks open only after selecting a restaurant in the sidebar.",
      "publicationTitle": "Master-data publication",
      "publicationReady": "checkpoint exists",
      "publicationPending": "no publication",
      "publicationBody": "Distribution and delivery diagnostics were moved out of the main dashboard.",
      "orderCountTitle": "Kitchen events",
      "orderCountValue": "no route",
      "orderCountBody": "The KDS summary is available only as an optional block now.",
      "averageCheckTitle": "Stock moves",
      "averageCheckValue": "no route",
      "averageCheckBody": "The stock block stays optional and is disabled by default."
    },
    "settings": {
      "button": "Configure blocks",
      "title": "Dashboard settings",
      "subtitle": "Choose the period, sales point, and visible blocks for the current operator.",
      "close": "Close dashboard settings",
      "period": "Period",
      "salesPoint": "Sales point",
      "allSalesPoints": "All sales points",
      "noSalesPoints": "Sales points not found",
      "blocks": "Blocks",
      "blockNames": {
        "categorySales": "Sales by category",
        "topItems": "Top items",
        "hourlyRevenue": "Average revenue by hour",
        "cashSessions": "Cash sessions",
        "settlements": "Sales and settlements",
        "kitchen": "Kitchen events",
        "stock": "Stock movements",
        "sync": "Sync",
        "cost": "Cost"
      }
    },
    "blocks": {
      "restaurantRequired": "Select a restaurant to load the block.",
      "quantity": "Qty",
      "categorySales": {
        "title": "Sales by category",
        "subtitle": "Category, quantity, and revenue for the selected business-date range.",
        "empty": "No category sales were found for the selected range."
      },
      "topItems": {
        "title": "Top items",
        "subtitle": "Best-selling items by quantity and revenue.",
        "empty": "No top-item data is available for the selected range."
      },
      "hourlyRevenue": {
        "title": "Average revenue by hour",
        "subtitle": "Average check size by the restaurant local hour.",
        "empty": "Hourly sales data is not available yet."
      },
      "settlements": { "title": "Sales and settlements", "subtitle": "Sales by check, money by channel and method" },
      "cashSessions": {
        "title": "Cash sessions",
        "subtitle": "Read-only summary of cash sessions and cash differences.",
        "empty": "No cash sessions were found for the selected range.",
        "stillOpen": "Still open",
        "noActualCash": "Not closed yet",
        "unknownSalesPoint": "No sales point",
        "notClosed": "Not closed",
        "table": {
          "salesPoint": "Point / session",
          "status": "Status",
          "expected": "Expected",
          "actual": "Actual",
          "activity": "Checks / orders",
          "closer": "Closed by"
        },
        "labels": {
          "difference": "Difference",
          "checks": "Checks",
          "orders": "Orders"
        },
        "statuses": {
          "open": "Open",
          "opened": "Open",
          "closed": "Closed"
        }
      },
      "kitchen": {
        "title": "Kitchen events",
        "subtitle": "KDS summary by station for the extended dashboard mode.",
        "empty": "No kitchen events were found for the selected range."
      },
      "stock": {
        "title": "Stock movements",
        "subtitle": "Operational stock-move summary by catalog item.",
        "empty": "No stock movements were found for the selected range."
      },
      "sync": {
        "title": "Sync",
        "subtitle": "Latest publication checkpoint for the selected restaurant.",
        "empty": "No publication has been created yet.",
        "version": "Version",
        "status": "Status"
      },
      "cost": {
        "title": "Cost",
        "subtitle": "Estimate based on the current stock-move summary without margin or COGS drill-down.",
        "empty": "No stock cost data is available.",
        "metric": "Stock cost total"
      }
    },
    "readiness": {
      "summary": "Completed",
      "restaurantSelected": "Restaurant selected",
      "rolesEmployees": "Roles and employees",
      "floorPlansTables": "Floor plans and tables",
      "catalogItems": "Catalog",
      "menuItems": "Menu",
      "modifiers": "Modifiers",
      "pricing": "Discounts and taxes",
      "edgeAssigned": "Edge assigned",
      "publicationExists": "Distribution exists",
      "ready": "Ready",
      "pending": "Action required"
    }
  },
  "reports": {
    "pageTitle": "Cloud reports",
    "pageDescription": "Read-only reporting workspace backed by safe Cloud projections. Cashier commands, Z-report printing, and shift closing stay on Edge.",
    "restaurantRequiredTitle": "Select a restaurant for reports",
    "restaurantRequiredDescription": "Reports uses restaurant-scoped Cloud projections and never combines data from different restaurants.",
    "salesAnalyticsTitle": "Restaurant sales",
    "checker": {
      "title": "Ticket activations by entrance",
      "description": "Successful activations and all validation attempts delivered by Edge.",
      "section": "Entrance section",
      "activations": "Activations",
      "checks": "Checks",
      "denied": "Denied",
      "emptyTitle": "No activations yet",
      "emptyDescription": "Data appears after mobile checker validations are synchronized from Edge."
    },
    "salesAnalyticsDescription": "Sales and revenue for the selected restaurant and date range.",
    "readOnlyBadge": "read-only projection",
    "unknownGroup": "No group",
    "actions": {
      "reload": "Reload reports",
      "retry": "Retry loading"
    },
    "filters": {
      "title": "Report filters",
      "dateFrom": "Date from",
      "dateTo": "Date to",
      "operationType": "Operation type",
      "allOperationTypes": "All operations",
      "salesPoint": "Sales point",
      "allSalesPoints": "All sales points",
      "salesPointHint": "Filters sales metrics in analytics and reports.",
      "shiftId": "Shift ID",
      "shiftIdPlaceholder": "Enter shift_id",
      "originalShiftId": "Original shift ID",
      "originalShiftIdPlaceholder": "Enter original_shift_id",
      "checkId": "Check ID",
      "checkIdPlaceholder": "Enter check_id",
      "reset": "Reset"
    },
    "operations": {
      "refund": "Refund",
      "cancellation": "Cancellation"
    },
    "summary": {
      "loaded": "Operations on this page",
      "refunds": "Refunds",
      "cancellations": "Cancellations",
      "limit": "Bounded limit",
      "saleEvents": "Sales events",
      "stockMoves": "Stock movements",
      "avgReady": "Average start → ready"
    },
    "olap": {
      "salesKitchenTitle": "Sales / kitchen aggregate",
      "salesKitchenDescription": "Bounded OLAP summary over business events and stock moves without raw payload, COGS, or margin.",
      "kitchenTimingTitle": "Kitchen timing",
      "kitchenTimingDescription": "Average KDS transitions by station for the selected business-date range.",
      "stockTitle": "Stock movement summary",
      "stockDescription": "Stock movement aggregate by catalog item. A negative net quantity is allowed and does not block sales.",
      "groupByBusinessDate": "group_by=business_date",
      "groupByCatalogItem": "group_by=catalog_item",
      "emptyTitle": "Sales / kitchen aggregate is empty",
      "emptyDescription": "Sales, kitchen, and related stock-movement events will appear after the operational flow runs.",
      "emptyTimingTitle": "Kitchen timing is empty",
      "emptyTimingDescription": "Data will appear after accepted/start/ready/served KDS lifecycle events.",
      "emptyStockTitle": "Stock movement summary is empty",
      "emptyStockDescription": "Data will appear after Cloud inventory processing and the OLAP stock-move projection run.",
      "noTimestamp": "No timestamp",
      "table": {
        "group": "Group",
        "saleEvents": "Sales events",
        "kitchenEvents": "Kitchen events",
        "stockMoves": "Stock moves",
        "moves": "Moves",
        "catalogItem": "Catalog item",
        "inQuantity": "IN qty",
        "outQuantity": "OUT qty",
        "netQuantity": "Net qty",
        "lastEvent": "Last event"
      },
      "timing": {
        "acceptReady": "Accept → ready",
        "startReady": "Start → ready",
        "readyServed": "Ready → served",
        "accepted": "accepted",
        "ready": "ready",
        "served": "served"
      }
    },
    "financialOperationsTitle": "Financial operations",
    "financialOperationsDescription": "Safe projection without raw payload, snapshot JSON, PIN or token material, and request dumps.",
    "emptyTitle": "No financial operations found",
    "emptyDescription": "Change the dates or filters. The endpoint returns a bounded page, not the full archive.",
    "noReason": "No reason provided",
    "table": {
      "type": "Type",
      "amount": "Amount",
      "discount": "Discount",
      "surcharge": "Surcharge",
      "tax": "Tax",
      "businessDate": "Business date",
      "shift": "Shift",
      "check": "Check",
      "disposition": "Disposition",
      "reason": "Reason",
      "cloudReceived": "Cloud received"
    },
    "pagination": {
      "previous": "Previous page",
      "next": "Next page",
      "range": "Showing {from}–{to}"
    },
    "planned": {
      "badge": "planned next",
      "salesPointRoute": "The current financial-operations route has no sales_point_id filter; it is planned next.",
      "salesPointAvailable": "Sales points loaded; the route filter is planned next",
      "salesPointEmpty": "No sales points found; the route filter is planned next",
      "salesProjection": {
        "title": "Extended KPIs and payment methods",
        "description": "Sales overview, payment methods, and check/payment drill-down will appear only after bounded reporting routes are confirmed."
      },
      "employeeShiftProjection": {
        "title": "Employee shifts",
        "description": "Shift summaries will use a Cloud read-only projection only, never POS-local endpoints."
      },
      "cashSessionProjection": {
        "title": "Cash sessions",
        "description": "Cash-session and cash-drawer reports remain read-only in Cloud and do not include Edge command controls."
      }
    }
  },
  "restaurants": {
    "selectorTitle": "Restaurant selection",
    "selectorHint": "The list is loaded through GET /restaurants.",
    "selectorLabel": "Restaurant",
    "selectorPlaceholder": "Select restaurant",
    "selectorAll": "All venues / server",
    "selectorGlobalCode": "",
    "sidebarLabel": "Active restaurant",
    "sidebarRegion": "Currency / zone",
    "sidebarLoaded": "Restaurants loaded",
    "selectedLabel": "Active restaurant",
    "notSelected": "Not selected",
    "actionRequiredTitle": "Select a restaurant for this section",
    "actionRequiredBody": "Open the restaurant directory or create a new restaurant to continue.",
    "openDirectory": "Open Restaurants",
    "createRestaurant": "Create restaurant",
    "addButton": "Add restaurant",
    "createOutcome": {"accepted": "Restaurant created, but the list could not be refreshed. Reload the list; do not create it again.", "rejected": "Restaurant creation rejected. Correct the cause and try again.", "unknown": "The restaurant creation outcome is unknown. Reload the list and check whether the restaurant appeared. This form will not send another create request; close it after checking.", "reload": "Reload list"},
    "modalCreateTitle": "New restaurant",
    "modalEditTitle": "Restaurant",
    "confirmArchiveTitle": "Archive restaurant?",
    "tabLockedHint": "Available after restaurant creation",
    "tabs": {
      "settings": "Settings",
      "sync": "Sync and publications"
    },
    "pageTitle": "Restaurants",
    "pageDescription": "Select a restaurant on the left to manage its sections and sales points. Use the pencil to open item settings.",
    "count": "Restaurant count",
    "formTitle": "Restaurant card",
    "listTitle": "Restaurants",
    "listDescription": "The list uses real Cloud API records; archiving is a separate command.",
    "empty": "Restaurant list is empty.",
    "actions": {
      "edit": "Edit",
      "archive": "Archive"
    },
    "edge": {
      "title": "Edge devices",
      "description": "Assign Edge devices to this restaurant or generate a pairing code.",
      "open": "Open Edge assignment",
      "modalTitle": "Restaurant Edge",
      "diagnosticsTitle": "Edge diagnostics"
    },
    "status": {
      "active": "Active",
      "archived": "Archived"
    },
    "form": {
      "editLegalEntities": "Edit legal entities",
      "legalEntities": "Legal entities",
      "legalEntitiesHint": "The first legal entity is the default for expenses. This list may be empty.",
      "addLegalEntity": "Add legal entity",
      "defaultLegalEntity": "Default",
      "moveLegalEntityUp": "Move up: {name}",
      "moveLegalEntityDown": "Move down: {name}",
      "removeLegalEntity": "Remove: {name}",
      "legalEntitiesOptional": "You can create a restaurant without a legal entity and assign one later.",
      "openLegalEntities": "Open legal entities to create one",
      "legalEntitiesContactManager": "Ask an employee with legal entity management permission to create one.",
      "noLegalEntities": "No legal entities use this restaurant’s currency",
      "legalEntityCurrencyMismatch": "Selected legal entities use a different currency. Remove them or restore the restaurant currency.",

      "name": "Name",
      "country": "Country code",
      "countryPlaceholder": "Select country…",
      "countryLoadFailed": "Could not load countries. Reopen the form to retry.",
      "timezone": "Timezone",
      "currency": "Currency",
      "businessDayMode": "Business day mode",
      "businessDayBoundary": "Business day boundary (local time)",
      "status": "Status",
      "create": "Create restaurant",
      "save": "Save changes",
      "cancel": "Cancel"
    },
    "salesPoints": {
      "title": "Sales points",
      "description": "Each sales point belongs to a restaurant and is bound to a single assigned Edge device in alpha.",
      "empty": "No sales points created yet.",
      "unassigned": "Edge is not assigned",
      "lockedHint": "Assign an Edge device to this restaurant first, then sales-point settings will become available.",
      "selectEdge": "Select Edge",
      "selectTable": "Select table",
      "fields": {
        "name": "Name",
        "analyticsTag": "Tag",
        "edge": "Edge",
        "table": "Default table",
        "status": "Status",
        "actions": "Actions",
        "active": "Active"
      },
      "actions": {
        "create": "Create",
        "save": "Save"
      },
      "status": {
        "active": "Active",
        "inactive": "Inactive"
      }
    },
    "sections": {
      "title": "Sales points and sections",
      "description": "Sales points and restaurant sections (floor plans, kitchen workshops, entrances) in one grid.",
      "addButton": "Add",
      "addSalesPoint": "Sales point",
      "addSection": "Section",
      "editSalesPoint": "Sales point",
      "editSection": "Section",
      "empty": "No sales points or sections created yet.",
      "selectRestaurantTitle": "Select a restaurant",
      "selectRestaurantBody": "Select a restaurant card on the left to show its sales points and sections.",
      "badges": {
        "salesPoint": "Sales point"
      },
      "modes": {
        "hall_section": "Floor plan",
        "kitchen_workshop": "Kitchen",
        "entrance": "Entrance"
      },
      "status": {
        "active": "Active",
        "draft": "Draft"
      },
      "noFloorPlan": "Floor plan is not linked",
      "noWarehouse": "Warehouse is not linked",
      "entranceNotAttached": "Entrance is not attached",
      "preparationPlaceNotAttached": "Preparation place is not attached",
      "openFloor": "Open floor plan and tables",
      "confirmArchiveTitle": "Archive?",
      "toast": {
        "saved": "Changes saved",
        "activated": "Section activated",
        "archived": "Archived"
      },
      "actions": {
        "create": "Create",
        "save": "Save",
        "activate": "Activate"
      },
      "form": {
        "name": "Name",
        "mode": "Mode",
        "floorPlan": "Floor plan",
        "floorPlanHint": "Link between the section and its floor plan.",
        "selectFloorPlan": "Select floor plan",
        "warehouse": "Warehouse",
        "warehouseHint": "Required before activating a kitchen section.",
        "effectiveDate": "Effective date",
        "effectiveDateHint": "Leave empty to use the restaurant current business date.",
        "retroactiveWarning": "A retroactive change starts a full inventory replay.",
        "selectWarehouse": "Select warehouse",
        "defaultWarehouse": "default",
        "noWarehouses": "No available warehouses",
        "noWarehousesHint": "Create a restaurant warehouse first. It will be selected for this section.",
        "noWarehousesNoPermission": "No available warehouses. Ask an employee with warehouse management permission.",
        "warehouseNamePlaceholder": "Warehouse name",
        "createWarehouse": "Create warehouse",
        "warehouseCreateFailed": "Could not create the warehouse. Check your permission and try again.",
        "entrance": "Entrance",
        "entranceHint": "Required before activating an entrance section.",
        "preparationPlace": "Preparation place",
        "preparationPlaceHint": "Catalog items with this value are routed to the kitchen workshop and consumed from its warehouse.",
        "preparationPlaceCreate": "Add preparation place",
        "preparationPlaceCreateFailed": "Could not add the preparation place. Check the code and try again.",
        "entranceCreate": "Add entrance",
        "entranceCreateFailed": "Could not add the entrance. Check the code and try again.",
        "selectTag": "Select tag",
        "active": "Active",
        "activationBlockedFloorPlan": "Cannot activate a hall section without an active table.",
        "activationBlockedTag": "Cannot activate an entrance section without an attached tag.",
        "activationBlockedWarehouse": "Cannot activate a kitchen section without an attached warehouse."
      }
    }
  },
  "publications": {
  "applyRejection": {
    "SYNC_PACKAGE_APPLY_FAILED": "POS rejected the package",
    "SYNC_SAME_REVISION_HASH_MISMATCH": "POS data did not match the package",
    "packageRevision": "Package revision",
    "lastApplied": "Last applied revision",
    "lastVerified": "Last revision verified by Cloud",
    "retryScheduled": "POS scheduled a retry",
    "retryUnscheduled": "POS did not schedule a retry"
  },
  "stream": "Stream",
  "verification": "State verification",
  "confirmedAt": "Confirmed",
  "streamStates": {
    "pending": "Pending",
    "offered": "Offered",
    "applied": "Applied",
    "verified": "Verified",
    "failed": "Failed"
  },
  "verificationStates": {
    "pending": "Awaiting verification",
    "verified": "Matches",
    "diverged": "Diverged"
  },

    "title": "Master-data delivery",
    "automaticDescription": "Cloud updates the latest packages automatically after Edge assignment and confirmed catalog changes.",
    "emptyTitle": "Delivery has not yet been created",
    "emptyDescription": "Latest packages will appear after assigning an Edge or the first successful automatic refresh.",
    "deliveryTitle": "Edge delivery status",
    "deliveryDescription": "The status is updated by the actual checkpoint of each Edge during sync/exchange.",
    "deliveryEmpty": "Assigned Edge devices are not registered in the delivery state yet.",
    "noSync": "exchange has not yet been executed",
    "noDeliveryError": "no error",
    "statusPending": "Waiting for ACK",
    "statusSynced": "Synchronized",
    "statusError": "Delivery error",
    "fields": {
      "version": "Version",
      "cloudVersion": "Cloud version",
      "status": "Status",
      "publishedAt": "Published",
      "updatedAt": "Updated",
      "publishedBy": "Published by",
      "packageHash": "Package hash",
      "nodeDeviceId": "Node device ID (optional)",
      "edgeAck": "Edge ACK",
      "lag": "Lag",
      "error": "Error",
      "lastSync": "Last exchange",
      "failures": "Consecutive errors"
    }
  },
  "edge": {
    "orderSearch": {
      "field": "Search by",
      "number": "Number",
      "phone": "Phone",
      "source": "Source / sales point",
      "reason": "Cancellation reason",
      "query": "Search",
      "from": "Date from",
      "to": "Date to",
      "search": "Search",
      "clear": "Reset",
      "datesRequired": "Numbers repeat each year: choose a date range.",
      "anonymous": "No guest details",
      "manual": "Manual"
    },
    "manualOrders": {
      "lineState": {"active": "Active", "cancelled": "Cancelled", "voided": "Voided", "unknown": "Status unavailable"},
      "title": "Manual delivery and pickup orders",
      "description": "Shows the latest Edge order version confirmed by Cloud. New changes may still be syncing.",
      "loading": "Loading orders…",
      "loadingDetail": "Loading order…",
      "empty": "No manual orders yet.",
      "more": "Show more",
      "detail": "Manual order details",
      "revision": "Revision",
      "lines": "Items",
      "received": "Received by Cloud",
      "node": "Edge node",
      "mode": { "delivery": "Delivery", "pickup": "Pickup" },
      "state": { "scheduled": "Scheduled", "preparing": "Preparing", "ready": "Ready", "handed_over": "Handed to courier", "completed": "Completed", "problem": "Problem", "cancelled": "Cancelled" }
    },
    "externalOrders": {
      "title": "External delivery orders",
      "description": "Cloud admission and fulfillment facts are separate from confirmed Edge results.",
      "loading": "Loading external orders…", "loadingDetail": "Loading order status…",
      "empty": "No external orders yet.", "more": "Show more", "detail": "External order status",
      "cloudStatus": "Cloud status", "edgeStatus": "Edge fulfillment", "courierStatus": "Courier status", "syncStatus": "Synchronization",
      "version": "Version", "waiting": "Waiting reason", "reason": "Review code", "facts": "Delivery service facts",
      "noFacts": "No delivery service facts yet.", "noEdgeState": "No Edge confirmation", "noCourierState": "No courier information",
      "pendingNotice": "Cloud saved the request. The restaurant has not yet confirmed acceptance.",
      "state": {
        "pendingEdge": "Waiting for Edge", "pendingOrder": "Waiting for order acceptance", "pending": "Pending",
        "awaitingOperator": "Waiting for staff", "awaitingPrice": "Waiting for price approval",
        "awaitingAction": "Waiting for action", "accepted": "Accepted by restaurant", "rejected": "Rejected",
        "cancelled": "Cancelled", "expired": "Expired", "applied": "Applied",
        "reconciliation": "Needs reconciliation", "unknown": "Outcome unknown", "diverged": "Diverged",
        "synced": "Synchronized", "problem": "Problem", "scheduled": "Scheduled",
        "preparing": "Preparing", "ready": "Ready", "handedOver": "Handed to courier", "completed": "Completed",
        "assigned": "Courier assigned", "enRouteToPickup": "Courier en route to pickup", "arrived": "Courier arrived",
        "unassigned": "Courier unassigned", "pickedUp": "Picked up", "delivered": "Delivered", "edgeOffline": "Edge offline"
      }
    },
    "deliveryAssignment": {
      "title": "Delivery Edge",
      "description": "The Edge assigned to delivery requests is managed separately from device pairing.",
      "state": { "unassigned": "Unassigned", "active": "Assigned", "fencing": "Switching Edge" },
      "generation": "Generation",
      "currentNode": "Current Edge",
      "newNode": "New Edge",
      "selectNode": "Select an active Edge",
      "noEligibleNode": "This restaurant has no other active Edge.",
      "assign": "Assign for delivery",
      "startFence": "Start Edge switch",
      "fenceTitle": "Start switching the delivery Edge?",
      "fenceWarning": "The previous Edge must confirm it has stopped. If it is offline, the switch remains pending and will not automatically move to another Edge.",
      "fencePending": "Waiting for the previous Edge to confirm it has stopped. A new Edge cannot be assigned yet.",
      "fenceConfirmed": "The previous Edge confirmed it has stopped. Select another active Edge."
    },
    "pageTitle": "Edge & Sync",
    "pageDescription": "Devices remain server-owned until assignment. Assigned devices appear under the selected restaurant together with their sync log and delivered master data.",
    "devicesTitle": "Unassigned devices",
    "restaurantDevicesTitle": "Restaurant devices",
    "restaurantDevicesHint": "The list is loaded from restaurant-owned Edge nodes. A device appears here after direct assignment or pairing confirmation on Edge.",
    "emptyDevicesTitle": "No devices found",
    "emptyDevicesDescription": "GET /devices/unassigned returned an empty list of pending devices.",
    "emptyRestaurantDevicesTitle": "Restaurant devices not found",
    "emptyRestaurantDevicesDescription": "The selected restaurant does not have any Edge nodes assigned yet.",
    "assignAction": "Assign device",
    "assignmentStatus": "Assignment status",
    "lastSeen": "Last connection",
    "notReported": "not reported",
    "appVersion": "Version",
    "versionNotReported": "version unknown",
    "noDeviceSelected": "Device not selected",
    "noDeviceSelectedDescription": "Select a restaurant device or assign a pending device to view its sync log and master data.",
    "pairingTitle": "Pairing code",
    "pairingHint": "The code is shown only immediately after the API response and is not saved in local/session storage.",
    "generatePairing": "Generate pairing code",
    "pairingVisibleNow": "The code value is only available in the current screen session.",
    "pairingId": "Pairing ID",
    "expiresAt": "Expires",
    "hidePairing": "Hide code",
    "eventsTitle": "Incoming sync events",
    "emptyEventsTitle": "No events found",
    "emptyEventsDescription": "The event list is empty for the selected device.",
    "packagesTitle": "Delivered master data",
    "emptyPackagesTitle": "No packages found",
    "emptyPackagesDescription": "No Cloud -> Edge packages are stored for the selected node device.",
    "packages": {
      "stream": "Stream",
      "version": "Version",
      "mode": "Mode",
      "updated": "Updated",
      "payload": "Payload summary",
      "payloadHidden": "payload is hidden"
    },
    "statusBand": {
      "assignedDevices": "Assigned Edge devices",
      "pendingDevices": "pending",
      "deliveryVersion": "Delivery version",
      "lag": "Lag",
      "lastError": "Last error",
      "noDelivery": "delivery state missing"
    },
    "refreshing": "Refreshing...",
    "status": {
      "pending": "pending",
      "assigned": "assigned",
      "rejected": "rejected",
      "expired": "expired",
      "unassigned": "unassigned",
      "revoked": "revoked"
    },
    "terminalNameLabel": "Terminal name",
    "terminalNamePlaceholder": "For example, Register 1",
    "renameTerminal": "Rename terminal",
    "guestsStorageLabel": "Guests are stored on Edge",
    "guestsStorageOnHint": "Full copy of the guest database on the terminal: guest search and creation work without Cloud.",
    "guestsStorageOffHint": "Guests are stored in Cloud only: the terminal searches guests online and uses an anonymous guest when offline.",
    "guestsStorageFailed": "Could not save the guest storage setting. Check the permission to edit guests and try again.",
    "saveRename": "Save name",
    "deactivate": "Deactivate",
    "reactivate": "Reactivate",
    "archive": "Archive",
    "cancel": "Cancel",
    "lifecycle": {
      "active": "Active",
      "deactivated": "Deactivated",
      "archived": "Archived"
    },
    "archiveConfirmTitle": "Archive the terminal?",
    "archiveConfirmDescription": "The terminal will be unlinked from the restaurant, hidden from the list by default and will not be available for re-pairing. The action is irreversible from this screen.",
    "events": {
      "receiptId": "Receipt ID",
      "eventType": "Event type",
      "deviceId": "Device ID",
      "aggregate": "Aggregate",
      "occurredAt": "Occurred at",
      "receivedAt": "Cloud received at",
      "payloadHash": "Payload SHA256"
    },
    "gaps": {
      "title": "Sync gaps",
      "emptyTitle": "No sequence breaks found",
      "emptyDescription": "There are no open producer gaps for the selected device.",
      "range": "Range",
      "status": "Status",
      "continuity": "Continuity",
      "highest": "Highest",
      "contiguous": "Contiguous",
      "incident": "Incident",
      "diagnostic": "Diagnostics",
      "snapshot": "Snapshot",
      "resolve": "Tombstone",
      "reasonPlaceholder": "Reason",
      "snapshotCreated": "Snapshot recorded",
      "resolved": "Gap closed with tombstone"
    }
  },
  "catalog": {
    "pageTitle": "Catalog management",
    "pageDescription": "The tenant catalog is prepared before restaurant menu overrides are created. Items, folders, tags, and item-tag commands do not require a selected restaurant.",
    "readiness": "Route status",
    "blockedTitle": "Section is temporarily unavailable",
    "blockedDescription": "Check master-data route availability and reload the section.",
    "kinds": {
      "dish": "Dish",
      "good": "Stock item",
      "semi_finished": "Semi-finished product",
      "service": "Service"
    },
    "statuses": {
      "draft": "Draft",
      "published": "Published",
      "archived": "Archived"
    },
    "shared": {
      "edit": "Edit",
      "save": "Save",
      "cancel": "Cancel",
      "archive": "Archive",
      "archiveConfirm": "Confirm that you want to archive this record.",
      "noFolder": "No folder"
    },
    "items": {
      "title": "Catalog items",
      "listTitle": "Items list",
      "empty": "No catalog items found.",
      "actions": {
        "create": "Create item"
      },
      "stockRoles": {
        "stock_leaf": "Stock item",
        "recipe_required": "Consume by recipe",
        "non_inventory": "No inventory tracking"
      },
      "fields": {
        "name": "Name",
        "sku": "SKU",
        "skuGenerating": "Generating…",
        "duplicateNameWarning": "Ingredients with this name already exist in the organization. Check their SKU and unit. You can still save.",
        "skuGeneratedHint": "Assigned automatically by the numerator and cannot be changed after saving.",
        "skuGenerationError": "Could not get a number. Click \"Regenerate\" to retry.",
        "skuRegenerate": "Generate a new SKU",
        "kind": "Type",
        "status": "Status",
        "baseUnit": "Unit",
        "baseUnitAddCustom": "Add custom unit",
        "baseUnitCustomPlaceholder": "For example: tray",
        "baseUnitCreate": "Add unit",
        "baseUnitCreateFailed": "Could not add the unit. Check the code and try again.",
        "baseUnitWeightGrams": "Base unit weight in grams",
        "baseUnitWeightGramsHint": "Reference value for recipe batch weight. It does not affect stock, ledger entries, or costing.",
        "baseUnitWeightGramsInvalid": "Enter a positive number with no more than 6 decimal places.",
        "preparationTag": "Preparation place",
        "preparationTagHint": "Catalog item tag for kitchen routing: when it matches the preparation place of an active workshop, the order is routed to that workshop.",
        "preparationTagEmpty": "Not selected",
        "stockRole": "Inventory role",
        "stockRoleHint": "Controls direct stock consumption, recipe explosion, or no inventory movement.",
        "stockBaseUnit": "Stock base unit",
        "stockBaseUnitHint": "Cloud stores stock, ledger quantities, and costing for this item in this unit.",
        "stockBaseUnitRequired": "Select a unit",
        "stockBaseUnitUnused": "Not used for the selected role",
        "stockBaseUnitInvalid": "An active stock base unit is required for a stock item.",
        "folder": "Folder",
        "accountingCategory": "Tag",
        "accountingCategoryCreate": "Add tag",
        "qrConfirmationEnabled": "QR confirmation",
        "validityMode": "Validity mode",
        "validityExpiresAt": "Valid until",
        "validityModes": {
          "cash_session": "Cash session",
          "business_date": "Business date",
          "absolute_date": "Specific date"
        }
      }
    },
    "folders": {
      "title": "Catalog folders",
      "listTitle": "Folder list",
      "empty": "No folders found.",
      "actions": {
        "create": "Create a folder"
      },
      "fields": {
        "name": "Name",
        "parent": "Parent folder",
        "root": "Root level",
        "sortOrder": "Sort order",
        "status": "Status"
      }
    },
    "parameters": {
      "title": "Folder parameters",
      "listTitle": "Folder parameters",
      "empty": "No folder parameters found.",
      "actions": {
        "create": "Create parameter"
      },
      "fields": {
        "folder": "Folder",
        "selectFolder": "Select folder",
        "key": "Parameter key",
        "valueType": "Value type",
        "valueJson": "JSON value",
        "status": "Status"
      }
    },
    "tags": {
      "title": "Catalog tags",
      "listTitle": "List of tags",
      "empty": "No tags found.",
      "actions": {
        "create": "Create tag"
      },
      "fields": {
        "name": "Name",
        "code": "Code",
        "status": "Status"
      }
    },
    "itemTags": {
      "title": "Catalog item tags",
      "commandOnly": "Preparation places are assigned to catalog items and remain unchanged when prices or menu composition change.",
      "success": "The command completed successfully.",
      "actions": {
        "assign": "Assign tag"
      },
      "fields": {
        "item": "Catalog item",
        "tag": "Tag",
        "selectItem": "Select item",
        "selectTag": "Select tag"
      },
      "tagBoundToSection": "Tag assigned to section"
    }
  },
  "catalogMenu": {
    "quarantineBadge": "Quarantine K",
    "pageTitle": "Catalog",
    "pageDescriptionTenant": "Tenant-wide catalog: folders, items, services.",
    "pageDescriptionRestaurant": "Tenant-wide catalog; menu positions open inside the item card without limiting results to the active restaurant.",
    "restaurantDisabledHint": "Restaurant-specific actions are hidden or unavailable until you select a restaurant.",
    "archiveTitle": "Archive this record?",
    "archiveConfirm": "Confirm that you want to archive this record.",
    "toast": {
      "saved": "Changes saved",
      "archived": "Record archived"
    },
    "modes": {
      "catalog": "Catalog only",
      "menu": "Menu only"
    },
    "search": {
      "label": "Search",
      "placeholder": "Search by name, SKU or category"
    },
    "actions": {
      "new": "New",
      "newFolder": "Catalog folder",
      "newItem": "Catalog item",
      "assignTag": "Assign tag",
      "newMenuCategory": "Menu category",
      "newMenuItem": "Menu item",
      "sell": "Put on sale"
    },
    "context": {
      "open": "Open details",
      "bulkPriceChange": "Bulk price change"
    },
    "saleState": {
      "forSale": "Up for sale"
    },
    "empty": {
      "catalogTitle": "Catalog is empty"
    },
    "menuTree": {
      "noCategory": "No menu category"
    },
    "tree": {
      "folders": "Catalog folders",
      "allItems": "All items",
      "menuCategories": "Menu categories",
      "allMenuItems": "All menu items"
    },
    "table": {
      "saleState": "Sale"
    },
    "availability": {
      "title": "Availability",
      "always": "Always available",
      "windowsHint": "The item is available only on the selected days and time windows.",
      "addWindow": "Add window",
      "window": "Window",
      "removeWindow": "Remove window",
      "days": "Days of week",
      "from": "From",
      "to": "To",
      "unsupported": "The saved availability schema is unsupported. Add a window to replace it with the current format.",
      "unsupportedShort": "Unsupported schema",
      "windowCount": "{count} windows",
      "dayLabels": {
        "mon": "Mon",
        "tue": "Tue",
        "wed": "Wed",
        "thu": "Thu",
        "fri": "Fri",
        "sat": "Sat",
        "sun": "Sun"
      }
    },
    "detail": {
      "emptyTitle": "Select node",
      "emptyDescription": "Folder, catalog item, or menu details will appear here.",
      "selectRestaurantForMenu": "Select a restaurant to see menu overrides or put the item up for sale."
    },
    "nodeKinds": {
      "catalog-folder": "Catalog folder",
      "catalog-item": "Catalog item",
      "menu-category": "Menu category",
      "menu-item": "Menu item"
    },
    "dialogTitles": {
      "createFolder": "New catalog folder",
      "editFolder": "Edit catalog folder",
      "createItem": "New catalog item",
      "editItem": "Edit catalog item",
      "createTag": "New tag",
      "editTag": "Edit tag",
      "assignTag": "Assign tag",
      "createMenuCategory": "New menu category",
      "editMenuCategory": "Edit menu category",
      "createMenuItem": "New menu item",
      "editMenuItem": "Edit menu item"
    },
    "workspace": {
      "tabs": {
        "card": "Card",
        "recipes": "Recipe",
        "menuPositions": "Menu positions"
      },
      "menuDescription": "All restaurant-level menu items for this catalog item.",
      "routingTagsTitle": "Preparation and inventory routing",
      "routingTagsDescription": "The catalog item tag selects the kitchen workshop, its printing route, and the warehouse used for consumption. It remains stable when menu prices change.",
      "routingTagsEmpty": "No preparation places assigned.",
      "addToMenu": "Add to menu",
      "restaurant": "Restaurant",
      "selectRestaurant": "Select a restaurant",
      "noTaxProfile": "No tax profile",
      "emptyTitle": "This item is not in a menu yet",
      "emptyDescription": "Add it to one or more restaurants.",
      "noEligibleRestaurants": "Every active restaurant already has a menu item for this catalog item.",
      "resultSaved": "created",
      "resultFailed": "failed",
      "editMenuPosition": "Edit menu item",
      "saveCardFirst": "Save the catalog item card first.",
      "recipesDescription": "All recipe versions for this item in chronological order.",
      "recipesCreateNew": "New recipe card",
      "recipesEmptyTitle": "No recipe cards yet",
      "recipesEmptyDescription": "Create and review the recipe card in the inventory section.",
      "recipesNoRestaurantTitle": "Select a restaurant",
      "recipesNoRestaurantDescription": "Recipe cards are restaurant-specific, so history is available after a restaurant is selected."
    },
    "bulkChange": {
      "selectItem": "Select item for bulk change",
      "action": "Menu change",
      "title": "Menu change",
      "description": "Pick a restaurant, set the price and sale status for the selected catalog items, and a single availability window for the whole document. Currency is the restaurant currency and cannot be changed.",
      "priceLabel": "Price",
      "activeLabel": "Up for sale",
      "removeLine": "Remove from batch",
      "emptySelection": "No items to show for the selected restaurant.",
      "selectRestaurantHint": "Select a restaurant to set prices and status for the selected items.",
      "restaurantRequired": "Select a restaurant for this document.",
      "submit": "Apply",
      "applied": "Menu updated"
    }
  },
  "menu": {
    "items": {
      "title": "Menu items",
      "empty": "No menu items found.",
      "actions": {
        "create": "Create item"
      },
      "fields": {
        "catalogItem": "Catalog item",
        "selectCatalogItem": "Select catalog item",
        "category": "Menu category / folder",
        "menuCategory": "Menu category / folder",
        "tag": "Tag",
        "tagCreate": "Add tag",
        "tagHint": "Menu item label saved in the order line snapshot. Kitchen routing is configured separately in the catalog item’s Preparation place field.",
        "tagCreateFailed": "Could not add the tag. Check the code and try again.",
        "taxProfile": "Tax profile",
        "name": "Name",
        "price": "Price",
        "currency": "Currency",
        "status": "Status",
        "runtimeStatus": "Runtime status",
        "station": "Station routing key",
        "availability": "Availability"
      },
      "runtimeStatuses": {
        "available": "available",
        "unavailable": "unavailable",
        "hidden": "hidden"
      }
    },
    "categories": {
      "title": "Menu categories",
      "commandOnly": "Category creation is supported, but list and update routes are not confirmed. This section therefore provides a command-only form.",
      "success": "Category created.",
      "actions": {
        "create": "Create category"
      },
      "fields": {
        "name": "Name",
        "sortOrder": "Order"
      }
    }
  },
  "modifiers": {
    "pageTitle": "Modifiers",
    "pageDescription": "Groups, options and bindings use confirmed master-data routes.",
    "blockedTitle": "Modifier routes are not available",
    "blockedDescription": "Check availability of modifiers, menu and catalog endpoints.",
    "groups": {
      "title": "Modifier groups",
      "empty": "No modifier groups found.",
      "actions": {
        "create": "Create a group"
      },
      "fields": {
        "name": "Group name",
        "required": "Required group",
        "minCount": "Minimum",
        "maxCount": "Maximum"
      }
    },
    "options": {
      "title": "Modifier options",
      "empty": "No modifier options found.",
      "actions": {
        "create": "Create option",
        "activate": "Activate"
      },
      "fields": {
        "selectGroup": "Select group",
        "name": "Option name",
        "priceMinor": "Price minor"
      }
    },
    "bindings": {
      "title": "Modifier bindings",
      "empty": "Bindings not found.",
      "actions": {
        "create": "Create binding"
      },
      "fields": {
        "selectGroup": "Select group",
        "selectTarget": "Select target"
      },
      "targetTypes": {
        "menu_item": "Menu item",
        "catalog_item": "Catalog item",
        "folder": "Folder",
        "tag": "Tag"
      }
    }
  },
  "pricing": {
    "pageTitle": "Prices, discounts and taxes",
    "pageDescription": "Discounts and surcharges are pricing policies. Taxes apply only to menu item lines with a selected tax profile.",
    "blockedTitle": "Pricing and tax routes are unavailable",
    "blockedDescription": "Check master-data pricing endpoints and the selected restaurant.",
    "tabs": {
      "policies": "Discounts and surcharges",
      "taxes": "Tax profiles"
    },
    "actions": {
      "close": "Close",
      "retry": "Retry loading"
    },
    "assignment": {
      "fallbackContext": "In All restaurants mode, assignments are changed for the fallback restaurant",
      "selectedContext": "Assignments are changed for the selected restaurant",
      "enabledFor": "Enabled",
      "disabledFor": "Disabled",
      "unavailable": "No restaurant is available for assignment"
    },
    "toast": {
      "policyCreated": "Policy created.",
      "policyUpdated": "Policy saved.",
      "reordered": "Application order updated.",
      "assignmentUpdated": "Restaurant assignment updated.",
      "deliveryFeeUpdated": "Delivery fee setting saved.",
      "guestSettlementUpdated": "Guest settlement discount mode saved.",
      "deliveryOrderingUpdated": "Delivery ordering setting saved.",
      "taxProfileCreated": "Tax profile created.",
      "taxRuleCreated": "Tax rate created."
    },
    "guestSettlement": {
      "title": "Separate guest payment",
      "description": "The guest is moved with their dishes into a separate order and pays it the usual way. This setting defines what happens to the order-level discount.",
      "splitDiscounts": "Split discounts proportionally",
      "modeProportional": "Current mode: the order discount is split between the guest and the original order.",
      "modeSourceKeeps": "Current mode: the order discount stays with the original order.",
      "exampleProportional": "On: dishes worth 1,000, order discount 100, guest dishes worth 300 — the guest pays 270, the original order keeps 630.",
      "exampleSourceKeeps": "Off: in the same example the guest pays 300 and the original order 600. If the remaining dishes cannot carry the discount, the transfer is refused. Tax is recalculated and the difference is shown to staff before confirmation.",
      "feesNote": "In both modes fees are split by dishes and never charged twice.",
      "save": "Save"
    },
    "cancelReasons": {
      "title": "Delivery cancel reasons",
      "description": "One list for all restaurants. A reason is chosen when an order is cancelled, rejected or marked as a problem; a retired reason stays in the history. The write-off decision is only a flag on the event in this version: stock is not reversed automatically.",
      "create": "Add reason",
      "edit": "Edit reason “{name}”",
      "activate": "Reactivate “{name}”",
      "deactivate": "Retire “{name}”",
      "save": "Save",
      "cancel": "Cancel",
      "close": "Close",
      "active": "Active",
      "inactive": "Not in use",
      "commentRequired": "Required",
      "emptyTitle": "No reasons yet",
      "emptyDescription": "Add reasons, otherwise the delivery workspace cannot cancel or reject orders.",
      "columns": {
        "name": "Name",
        "code": "Code",
        "stock": "Write-off",
        "comment": "Comment",
        "status": "State",
        "actions": "Actions"
      },
      "stock": {
        "no_write_off": "Do not write off",
        "write_off": "Write off as a loss",
        "ask": "Staff decides"
      },
      "modal": {
        "createTitle": "New cancel reason",
        "editTitle": "Cancel reason"
      },
      "form": {
        "code": "Code",
        "codeHint": "2–64 characters: lowercase latin letters, digits and “_”. It cannot change after creation.",
        "codeInvalid": "The code starts with a letter and has only lowercase latin letters, digits and “_”.",
        "sortOrder": "Display order",
        "nameRu": "Name (Russian)",
        "nameEn": "Name (English)",
        "nameId": "Name (Bahasa Indonesia)",
        "stock": "Write-off decision",
        "stockHint": "“Staff decides” asks for a choice when cancelling.",
        "requiresComment": "Require a staff comment"
      }
    },
    "deliveryOrdering": {
      "title": "Delivery and pickup ordering",
      "description": "The schedule, modes and preparation time are published to the restaurant POS server. The POS server decides whether a specific order is accepted.",
      "enabled": "Accept orders",
      "paused": "Pause ordering",
      "autoAccept": "Accept requests automatically",
      "modes": "Modes:",
      "modeDelivery": "Delivery",
      "modePickup": "Pickup",
      "preparationMinutes": "Pickup preparation time, minutes",
      "notePreparation": "Preparation starts this long before the promised ready time. Changing it does not move already accepted orders.",
      "noteAutoAccept": "Automatic acceptance applies only when the external price fully matches the calculation; otherwise a manager approves the request.",
      "notePause": "Pause stops new requests, including preorders, but does not cancel accepted orders.",
      "noteNight": "An overnight interval belongs to its start day: closing the next day does not cut its night tail.",
      "weekly": "Weekly schedule",
      "noIntervals": "No intervals configured.",
      "weekday": "Weekday",
      "start": "Start",
      "end": "End",
      "remove": "Remove",
      "addInterval": "Add interval",
      "exceptions": "Date exceptions",
      "date": "Date",
      "closed": "Closed all day",
      "addException": "Add exception",
      "save": "Save",
      "alerts": {
        "title": "Queue highlighting and kitchen overload",
        "description": "Thresholds in minutes (0–1440). An empty field turns the rule off: the delivery workspace uses no fallback values and does not highlight orders by this rule.",
        "off": "Off",
        "fields": {
          "alert_intake_wait_warn_minutes": "Request waits for a decision longer than, minutes",
          "alert_release_late_minutes": "Time to start cooking but nothing released for longer than, minutes",
          "alert_prepare_warn_minutes": "Less than this is left until the promised ready time, minutes",
          "alert_courier_wait_warn_minutes": "A ready delivery waits for a courier longer than, minutes",
          "alert_pickup_wait_warn_minutes": "A ready pickup waits for the guest longer than, minutes",
          "alert_handover_overdue_grace_minutes": "Handover is overdue after, minutes past the promised time",
          "prep_override_max_extra_minutes": "Kitchen overload: maximum extra time, minutes",
          "prep_override_max_duration_minutes": "Kitchen overload: maximum duration, minutes"
        }
      },
      "weekdays": {
        "1": "Monday",
        "2": "Tuesday",
        "3": "Wednesday",
        "4": "Thursday",
        "5": "Friday",
        "6": "Saturday",
        "7": "Sunday"
      },
      "issues": {
        "modesRequired": "Select at least one mode.",
        "preparationRequired": "Set the preparation time.",
        "preparationRange": "Preparation time must be a whole number from 0 to 1440 minutes.",
        "intervalsRequired": "Add at least one weekly interval.",
        "intervalInvalid": "Check the intervals: start and end must differ.",
        "exceptionInvalid": "Check the exceptions: a date is required and unique, and a closed day has no intervals.",
        "alertRange": "Queue thresholds and overload limits must be whole numbers from 0 to 1440 minutes, or empty."
      }
    },
    "deliveryFee": {
      "title": "Delivery fee",
      "description": "Applied automatically once to delivery orders only. Pickup and separate guest settlement do not receive this fee.",
      "enabled": "Enable automatic fee",
      "policy": "Published fee policy",
      "selectPolicy": "Select a policy",
      "noPolicy": "Create and assign a published fee policy to this restaurant first.",
      "save": "Save"
    },
    "policies": {
      "title": "Discounts and surcharges",
      "empty": "No discounts or surcharges found.",
      "emptyDescription": "Create the first tenant-level policy. Restaurant assignment is enabled separately.",
      "orderHint": "A new policy is added to the end of the shared order. Use the row arrows to reorder it after saving.",
      "kindImmutable": "Policy kind is fixed when the policy is created.",
      "calculationModes": { "ordered": "Regular surcharge", "named_basis": "Fee on a selected basis" },
      "calculationBases": {
        "before_discounts_before_tax": "Price without tax, before discounts",
        "after_discounts_before_tax": "Price without tax, after discounts",
        "before_discounts_after_tax": "Price with tax, before discounts",
        "after_discounts_after_tax": "Price with tax, after discounts"
      },
      "feeTaxBehaviors": { "none": "No tax on fee", "inherit_line_profile": "Use item tax profile" },
      "validation": {
        "duplicateIndex": "Application order must be unique across non-archived rules."
      },
      "actions": {
        "create": "Create rule",
        "edit": "Edit policy",
        "moveUp": "Move up",
        "moveDown": "Move down"
      },
      "kinds": {
        "discount": "Discount",
        "surcharge": "Surcharge"
      },
      "amountKinds": {
        "fixed": "Fixed amount",
        "percentage": "Percentage"
      },
      "scopes": {
        "line": "Line",
        "order": "Order"
      },
      "labels": {
        "manual": "Manual override"
      },
      "columns": {
        "order": "Order",
        "policy": "Policy",
        "amount": "Value",
        "status": "Status",
        "assignment": "Assignment"
      },
      "modal": {
        "createTitle": "New discount or surcharge policy",
        "editTitle": "Edit policy"
      },
      "fields": {
        "name": "Name",
        "kind": "Policy kind",
        "scope": "Scope",
        "amountKind": "Amount kind",
        "amount": "Amount",
        "rate": "Rate",
        "applicationIndex": "Application order",
        "calculationMode": "Calculation mode",
        "calculationBasis": "Fee basis",
        "feeTaxBehavior": "Tax on fee",
        "status": "Status"
      }
    },
    "taxPackage": {
      "title": "Taxes",
      "description": "Tax rates apply only to lines. If a menu item has no tax profile, no tax is charged for that item.",
      "profilesTitle": "Profiles",
      "success": "Tax settings saved.",
      "invalidJson": "Tax settings must be structured lists.",
      "emptyLoaded": "Tax settings were not found.",
      "actions": {
        "load": "Load",
        "save": "Save",
        "createProfile": "Create profile",
        "createRule": "Create rate",
        "assign": "Enable for restaurant",
        "enable": "Enable",
        "disable": "Disable"
      },
      "forms": {
        "profile": "Tax profile",
        "rule": "Tax rate"
      },
      "modal": {
        "createProfileTitle": "New tax profile",
        "createRuleTitle": "New tax rate"
      },
      "fields": {
        "nodeDeviceId": "Node device ID",
        "reason": "Snapshot reason",
        "taxProfiles": "Tax profiles",
        "taxRules": "Tax rates",
        "serviceChargeRules": "Service charge rules",
        "profileName": "Profile name",
        "taxExempt": "Tax exempt",
        "ruleName": "Rate name",
        "ratePercent": "Rate, %",
        "calculationMoment": "Calculation base",
        "currency": "Policy currency",
        "currencyHelp": "Required for fixed rates. Chosen from restaurant currencies and cannot be changed after creation. A policy with a currency cannot be assigned to a restaurant with another currency.",
        "noCurrency": "No currency (percentage rates only)",
        "kind": "Rate type",
        "amountPerUnit": "Amount per unit",
        "mode": "Tax in price",
        "modeHelp": "The mode cannot be changed after the rate is created. Tax included in the price is extracted from it and does not increase the total.",
        "priority": "Priority",
        "status": "Status"
      },
      "labels": {
        "taxExempt": "tax exempt",
        "perUnit": "/ unit",
        "currencyMismatch": "The policy currency differs from the restaurant currency: it cannot be assigned to this restaurant.",
        "fixedNeedsCurrency": "Fixed rates are available only for a policy with a currency.",
        "enabledForRestaurant": "Enabled for selected restaurant",
        "notEnabledForRestaurant": "Not enabled for selected restaurant"
      },
      "kinds": {
        "percentage": "Percentage",
        "fixed": "Fixed amount per unit"
      },
      "modes": {
        "exclusive": "On top of price",
        "inclusive": "Included in price"
      },
      "moments": {
        "before_discounts_surcharges": "Before discounts and surcharges",
        "after_discounts_surcharges": "After discounts and surcharges",
        "final_order_total": "Final line total"
      },
      "emptyProfiles": "No tax profiles yet.",
      "emptyProfilesDescription": "Create a profile, then add one or more tax rates to it.",
      "emptyRules": "This profile has no rates.",
      "emptyRulesDescription": "Add a tax rate to the selected profile."
    }
  },
  "technical": {
    "businessDayModes": {
      "standard": "Standard business day",
      "twentyFourSeven": "24/7 mode"
    },
    "measurementUnits": {
      "pc": "Piece (pc)",
      "pcs": "Pieces (pcs)",
      "portion": "Portion (portion)",
      "service": "Service (service)",
      "g": "Gram (g)",
      "kg": "Kilogram (kg)",
      "ml": "Milliliter (ml)",
      "l": "Liter (l)"
    }
  },
  "staff": {
    "pageTitle": "Roles and employees",
    "pageDescription": "Organization-level POS Edge roles and employees, with restaurant access defined by assignments.",
    "blockedTitle": "Staff section is unavailable",
    "blockedDescription": "Roles, employees, or restaurants could not be loaded. Try again.",
    "actions": {
      "retry": "Retry"
    },
    "toast": {
      "employeeCreated": "Employee created",
      "employeeUpdated": "Employee updated",
      "cloudCredentialsUpdated": "Cloud credentials updated",
      "employeeSuspended": "Employee suspended",
      "employeeActivated": "Employee activated",
      "employeeRestored": "Employee restored from archive",
      "employeeArchived": "Employee archived",
      "roleAssigned": "Role assigned",
      "pinRotated": "PIN updated",
      "roleCreated": "Role created",
      "roleUpdated": "Role updated",
      "roleArchived": "Role archived"
    },
    "common": {
      "yes": "yes",
      "no": "no",
      "cancel": "Cancel",
      "save": "Save"
    },
    "tabs": {
      "employees": "Employees",
      "roles": "Roles and permissions"
    },
    "summary": {
      "activeEmployees": "Active employees",
      "suspendedEmployees": "Suspended",
      "pinConfigured": "PIN configured",
      "activeRoles": "Active Roles"
    },
    "roles": {
      "title": "Roles",
      "description": "Open a group to see individual permissions. A filled cell means the role has that permission.",
      "empty": "No roles found.",
      "emptyTitle": "No roles yet",
      "createTitle": "New role",
      "permissionCount": "Permission count",
      "overview": {
        "permissionGroup": "Permission group",
        "fullAccess": "Full access",
        "employeesShort": "staff"
      },
      "matrix": {
        "name": "Name",
        "employeeRows": "Employees with inherited permissions",
        "dictionary": "Code / name",
        "searchLabel": "Search permissions",
        "searchPlaceholder": "Code, name, or permission ID",
        "noMatches": "No permission found"
      },
      "actions": {
        "create": "Create role",
        "archive": "Archive role",
        "rename": "Rename role",
        "saveName": "Save role",
        "cancelRename": "Cancel role edit",
        "expandGroup": "Expand group",
        "collapseGroup": "Collapse group",
        "grantPermission": "Grant permission",
        "revokePermission": "Revoke permission"
      },
      "fields": {
        "profile": "Role profile",
        "customProfile": "Custom configuration",
        "name": "Role name",
        "active": "Role is active",
        "permissions": "Role permissions"
      },
      "confirm": {
        "archiveTitle": "Archive role?",
        "archiveDescription": "The role will no longer be available for new assignments. Reassign current employees separately."
      },
      "status": {
        "active": "Active",
        "archived": "Archived"
      }
    },
    "employees": {
      "title": "Employees",
      "description": "PIN is sent only in create and rotate commands. The UI shows only configuration state and credential version.",
      "createTitle": "Register employee",
      "createDescription": "Create an employee record with a role. Terminal and Backoffice access can be set now or later.",
      "editTitle": "Edit employee",
      "editDescription": "Change name, role, or restaurant access without exposing credential material.",
      "empty": "No employees found.",
      "emptyTitle": "No employees yet",
      "filteredEmptyTitle": "No matches",
      "filteredEmptyDescription": "Clear the filters or search, or select another role.",
      "pinConfigured": "PIN",
      "pinReady": "Configured",
      "pinMissing": "Not set",
      "pinVersion": "PIN version",
      "updatedAt": "Updated",
      "snapshotTitle": "Employee permission matrix",
      "snapshotDescription": "The snapshot is inherited from the role and is read-only. Employee-specific overrides are not supported.",
      "permissionCount": "Active permissions",
      "memberships": "Restaurant access",
      "allRestaurants": "All restaurants",
      "restaurantsCount": "restaurants",
      "noRestaurants": "No active restaurants found.",
      "organizationScope": "organization.manage automatically grants access to all current and future restaurants.",
      "searchLabel": "Search employees",
      "searchPlaceholder": "Search by name, role, or ID",
      "noActiveRoles": "Create or activate a role first.",
      "pinHelp": "The PIN is sent only with the create command and is never displayed after submission.",
      edgeSyncHelp: "Employee changes are sent to Edge automatically. Before PIN sign-in, check that the configuration is published and applied on the intended Edge.",
      "pinOptionalHelp": "Optional. Without a PIN the employee cannot sign in on Edge; set one later when editing.",
      "rotatePinHelp": "Leave blank to keep the current PIN. For an employee without a PIN, this sets the first PIN.",
      "cloudCredentialsHelp": "Fill login and password together to set or replace Cloud access.",
      "cloudCredentialsTitle": "Backoffice access (optional)",
      "cloudCredentialsOptionalHelp": "Set login and password together. Leave both blank to set access later when editing.",
      "permissionsShort": "permissions",
      "permissionNotice": "The employee inherits POS Edge permissions from the assigned role. Cloud operator RBAC is separate.",
      "sidecarTitle": "Security boundaries",
      "sidecarDescription": "This screen manages POS Edge permissions. It is not the production Cloud authorization boundary and never displays PINs, hashes, or raw payloads.",
      "filters": {
        "allStatuses": "All statuses",
        "allRoles": "All roles",
        "statusLabel": "Filter by status",
        "roleLabel": "Filter by role"
      },
      "summary": {
        "statusCard": "Lifecycle status",
        "total": "Employees",
        "pinReady": "PIN ready"
      },
      "actions": {
        "title": "Actions",
        "new": "New employee",
        "create": "Create employee",
        "edit": "Edit employee",
        "activate": "Activate",
        "restore": "Restore",
        "suspend": "Suspend",
        "archive": "Archive employee",
        "assignRole": "Assign role",
        "rotatePin": "Rotate PIN",
        "setPin": "Set PIN",
        "showSnapshot": "Show permissions",
        "hideSnapshot": "Hide permissions"
      },
      "fields": {
        "name": "Name",
        "login": "Cloud login",
        "password": "Cloud password",
        "role": "Role",
        "selectRole": "Select role",
        "pin": "PIN",
        "status": "Status",
        "rotatePin": "New PIN",
        "setPin": "Terminal PIN",
        "telegramLogin": "Telegram login"
      },
      "telegramLoginPlaceholder": "@username or chat_id",
      "telegramLoginHelp": "Bot chat_id or @username for cash-session close reports. A numeric chat_id is preferred.",
      "validation": {
        "cloudCredentials": "Enter a Cloud login and a password of at least 8 characters."
      },
      "confirm": {
        "suspendTitle": "Suspend employee?",
        "suspendDescription": "The employee will lose access at the next status check and can be activated later.",
        "archiveTitle": "Archive employee?",
        "archiveDescription": "The employee will no longer be able to sign in. Existing history is retained."
      },
      "status": {
        "active": "Active",
        "suspended": "Suspended",
        "archived": "Archived"
      }
    },
    "roleProfiles": {
      "cashier": "Cashier",
      "senior_cashier": "Senior cashier",
      "waiter": "Waiter",
      "manager": "Manager",
      "general_manager": "General manager",
      "kitchen": "Kitchen",
      "hostess": "Host",
      "checker": "Entrance checker",
      "support_admin": "Support admin"
    },
    "permissions": {
      "groups": {
        "organization": "Organization",
        "cloud": "Cloud",
        "shift": "Employee shifts",
        "cash": "Cash sessions",
        "sales": "Sales and orders",
        "delivery": "Delivery and pickup",
        "pricing": "Pricing",
        "payments": "Prechecks, payments, and checks",
        "print": "Printing and Edge settings",
        "checker": "Ticket checking",
        "kitchen": "Kitchen and stock",
        "sync": "Sync operations"
      },
      "items": {
        "organizationManage": "Manage the entire organization",
        "organizationIntegrations": "Manage external connections",
        "cloudTemplatesManage": "Manage Cloud receipt templates",
        "cloudEdgeDevicesManage": "Pair and assign Edge devices",
        "cloudEmployeePasswordsManage": "Change employee passwords",
        "cloudEmployeesRestore": "Restore employees from the archive",
        "cloudInventoryView": "View inventory documents",
        "cloudInventoryCapture": "Create inventory documents",
        "cloudInventoryApprove": "Approve inventory documents",
        "cloudInventoryPost": "Post inventory documents",
        "cloudInventoryUnpost": "Unpost inventory documents",
        "cloudInventoryDelete": "Delete inventory documents",
        "cloudInventoryWarehousesManage": "Manage warehouses",
        "guestsRead": "View guest profiles",
        "guestsWrite": "Edit guest profiles",
        "employeeShiftOpen": "Open employee shift",
        "employeeShiftClose": "Close employee shift",
        "employeeShiftViewCurrent": "View current employee shift",
        "employeeShiftRecent": "View recent employee shifts",
        "cashSessionOpen": "Open cash session",
        "cashSessionClose": "Close cash session",
        "cashSessionViewCurrent": "View current cash session",
        "cashDrawerEvent": "Record cash drawer event",
        "shiftSummaryView": "View shift summary",
        "catalogView": "View catalog",
        "floorView": "View floor",
        "menuView": "View menu",
        "orderCreate": "Create order",
        "orderView": "View order",
        "posGuestsView": "View guests on POS",
        "posGuestsManage": "Manage guests on POS",
        "posGuestsTransfer": "Transfer a guest to a separate bill",
        "posDeliveryCreate": "Create delivery and pickup orders",
        "posDeliveryPrepOverride": "Manual preparation delay",
        "posDeliveryManage": "Accept delivery requests and manage fulfillment",
        "posDeliveryPriceApprove": "Approve external delivery price",
        "posExternalPaymentConfirm": "Confirm external payment with a reason",
        "orderAddLine": "Add order line",
        "orderChangeQuantity": "Change quantity",
        "orderVoidLine": "Void order line",
        "orderClose": "Close order",
        "pricingView": "View pricing",
        "pricingDiscountApply": "Apply discount",
        "pricingSurchargeApply": "Apply surcharge",
        "precheckIssue": "Issue settlement",
        "precheckView": "View precheck",
        "precheckReprint": "Reprint precheck",
        "precheckCancelRequest": "Request precheck cancellation",
        "precheckCancel": "Cancel settlement",
        "paymentCash": "Accept cash payment",
        "paymentCardManual": "Accept manual card payment",
        "paymentOther": "Accept other payment",
        "paymentRefund": "Refund payment",
        "checkView": "View check",
        "checkReprint": "Reprint check",
        "printStatus": "View print queue",
        "printRetry": "Retry printing",
        "printRoutingView": "View print routing",
        "printRoutingManage": "Manage print routing",
        "orderCancelUnconfirmed": "Cancel order without print confirmation",
        "checkerUse": "Check and redeem tickets",
        "kitchenView": "View kitchen screen",
        "kitchenStatusChange": "Change kitchen status",
        "kitchenCatalogView": "View kitchen catalog",
        "kitchenRecipeView": "View recipes",
        "kitchenRecipeSuggest": "Suggest recipe changes",
        "kitchenCatalogSuggest": "Suggest catalog changes",
        "kitchenStockReceipt": "Record stock receipt",
        "kitchenStockInventoryCount": "Record inventory count",
        "kitchenStockWriteOff": "Record write-off",
        "kitchenStockTransfer": "Record warehouse transfer",
        "kitchenProductionComplete": "Complete production",
        "kitchenStopListView": "View stop list",
        "kitchenStopListUpdate": "Update stop list",
        "syncView": "View sync state",
        "syncRetryFailed": "Retry failed sync",
        "syncGapView": "View sync gaps",
        "syncGapDiagnose": "Create gap diagnostics",
        "syncGapResolve": "Resolve sync gaps"
      }
    }
  },
  "licenses": {
    "pageTitle": "Licenses",
    "noModulesTitle": "No capabilities available",
    "unavailableTitle": "Availability is not confirmed",
    "retryDescription": "Refresh to check availability.",
    "pageDescription": "The current snapshot of the external License Server determines the visibility of the Cloud and POS Edge licensed sections.",
    "emptyTitle": "License snapshot not found",
    "emptyDescription": "Check the License Server, tenant/server configuration, and availability of the /license/entitlements endpoint.",
    "active": "Active",
    "notActive": "Not available",
    "enabled": "Enabled",
    "disabled": "Disabled",
    "refreshCooldown": "Retry after",
    "fields": {
      "tenant": "Tenant ID",
      "server": "Server ID",
      "status": "Status",
      "version": "Version",
      "modules": "Modules",
      "issuedAt": "Issued",
      "expiresAt": "Expires"
    },
    "modules": {
      "cloudSubscription": "Cloud back office and data exchange",
      "tableMode": "Floor plans and tables",
      "kitchenMode": "Kitchen and inventory",
      "waiterSpace": "Waiter access",
      "telegramWorker": "Telegram reports",
      "guests": "Guests",
      "delivery": "Delivery and pickup",
      "ticketMode": "Tickets and validation"
    }
  },
  "floor": {
    "pageTitle": "Floor plans",
    "pageDescription": "Create floor plans and save table positions with Save.",
    "blockedTitle": "Floor routes are not available",
    "blockedDescription": "Check the availability of master-data floor endpoints and the selected restaurant.",
    "shared": {
      "status": "Status",
      "archiveConfirm": "The entry will no longer be available for new operations. History will be preserved."
    },
    "floorPlans": {
      sections: "Floor plan sections",
      sectionsHint: "Select at least one section. The technical section is hidden; move occupied sections in the section editor.",
      sectionOccupied: "In “{name}”",
      moveHint: "Moving a section preserves table position percentages. Check table positions in the new floor plan.",

      "title": "Floor plans",
      "description": "Floor plans are created, updated, and archived through route-backed API operations.",
      "empty": "No floor plans found.",
      "actions": {
        "create": "Create floor plan"
      },
      "fields": {
        "name": "Floor plan name"
      }
    },
    "tables": {
      "title": "Tables",
      "description": "Each table is assigned to a loaded floor plan; manager workflows never require manual UUID entry.",
      "empty": "No tables found.",
      "noFloorPlans": "Create an active floor plan first.",
      "noSections": "Create an active hall section first.",
      "noFloorPlan": "No floor plan",
      "actions": {
        "create": "Create table"
      , edit: "Edit table", reread: "Reload floor plan", },
      "fields": {
        "floorPlan": "Floor plan",
        "selectFloorPlan": "Select floor plan",
        "section": "Section",
        "selectSection": "Select section",
        "name": "Table name",
        "seats": "Number of seats"
      }
    , layoutReview: "Data refreshed. Review the table placement and save your changes.",
    pendingLayouts: "Tables changed: {count}", },
    "preview": {
      "title": "Plan preview",
      "description": "The preview groups tables by floor plan and shows readiness without saving coordinates.",
      "empty": "A preview will appear after a floor plan is created.",
      "noTables": "There are no tables in the floor plan yet."
    }
  },
  "sections": {
    "blocked": "This section is available after selecting a restaurant and confirming backend contracts."
  },
  "ui": {
    "loading": "Loading data...",
    "retry": "Retry",
    "noDataTitle": "No data yet",
    "noDataBody": "Data will appear after the API is connected and responds successfully."
  },
  "errors": {
    role: { versionConflict: "The role changed. Reload the list before editing again." },
    platformAccess: {"invalidRequest": "Invalid platform access request.", "unavailable": "Platform access is unavailable. Try opening Cloud from the platform again.", "denied": "Your current Cloud session cannot perform this action. Use your ordinary employee sign-in.", "notFound": "This request or link is unavailable or has expired.", "conflict": "The request or employee link changed. Refresh access."},
    sectionPreparationPlaceInUse: "This preparation place is already linked to another section, including drafts. Choose another place or open the existing section.",
    menuTaxProfileUnavailable: "A menu item tax profile is unavailable to this restaurant. Assign a published profile with a matching currency or change the item reference before publishing.",
    taxProfileInUse: "This tax profile is used by menu items. Change the listed item references before disabling the profile or its assignment.",
    taxProfiles: "Tax profiles",
    taxMenuItems: "Menu items",
    sectionOwner: "Link owner",
    floorPlanSectionsRequired: "A floor plan must retain at least one section. Select a hall section.",
    floorPlanSectionInUse: "The section belongs to another floor plan. Move it in the section editor or select an available section.",
    floorPlanSectionInvalid: "Only non-default hall sections of this restaurant can belong to a floor plan. Check the selection.",
    "salesPointFieldsRequired": "Enter the sales point name and analytics category.",
    "salesPointTableInvalid": "The default table is unavailable. Select an active table in an active section of this restaurant.",
    "salesPointEdgeUnassigned": "The terminal is not assigned to this restaurant. Connect it under Devices and select it again.",
    "salesPointEdgeInUse": "The terminal already serves an active sales point. Select a free terminal or edit the existing sales point.",
    "salesPointLastActive": "The last active sales point cannot be disabled. Create another one first.",
    "salesPointOpenCashSession": "This sales point has an open cash session. Close it on the current terminal before changing its assignment or disabling it.",
    sectionWarehouseRequired: "Choose a write-off warehouse, then activate the workshop. A draft can be saved without a warehouse.",
    warehouseDefaultUnsetForbidden: "The restaurant must have a default warehouse. Make another active warehouse the default.",
    warehouseFirstMustBeDefault: "The first restaurant warehouse must be the default. Enable “Default warehouse”.",
    warehouseInactiveCannotBeDefault: "An inactive warehouse cannot be the default. Activate the warehouse first.",
    warehouseDefaultChanged: "Another operator has already changed the default warehouse. Refresh the list before trying again.",
    supportDetails: "Support details",
    supportCode: "Support reference",
    supportCopy: "Copy support reference",
    supportCopied: "Support reference copied.",
    supportCopyFailed: "Could not copy. Select and copy the support reference manually.",
    warehouseCreateApplicationFailed: "The warehouse could not be created due to an application error. Your input remains in the form. Contact support.",
    mutationResultUnknown: "Could not obtain the result. Your input is preserved. Check the list before trying again.",
    sectionCreatedWarehouseAssignmentFailed: "The workshop was created, but the warehouse was not assigned. Your input is preserved. Check the selected warehouse and retry the assignment.",
    sectionSavedWarehouseAssignmentFailed: "The workshop was saved, but the warehouse was not assigned. Your input is preserved. Check the selected warehouse and retry the assignment.",
    sectionWarehouseAssignmentUnknown: "The workshop was saved, but the warehouse assignment result is unknown. Your input is preserved. Check the list before trying again.",

    floorLayoutConflict: "Another operator changed the table layout. Reload it before saving.",
    modifierRevisionConflict: "Another operator changed this assignment or price. Reload it before saving.",

    "auth": { "accessDenied": "Access denied. Check your permissions and the selected restaurant." },
    "currencyInUse": "This currency is referenced by current or historical data.",
    "restaurantCurrencyImmutable": "Restaurant currency is set at creation and cannot be changed.",
    "restaurantLimitReached": "The server already has 50 active restaurants. Archive a restaurant before creating or restoring another one.",
    "restaurantCountryRequired": "Enter an ISO two-letter country code.",
    "restaurantTimezoneNotInCatalog": "Select a timezone from the directory.",

    "delivery": {
      "external_order": {
        "external_order_unauthenticated": "Your session ended. Sign in again.",
        "external_order_scope_denied": "You do not have permission to view external orders.",
        "external_order_not_found": "External order was not found in this restaurant.",
        "external_order_invalid_cursor": "This external order page is unavailable. Refresh the list.",
        "external_order_unavailable": "External orders are temporarily unavailable."
      },
      "manual_order": {
        "manual_order_unauthenticated": "Your session ended. Sign in again.",
        "manual_order_scope_denied": "You do not have permission to view manual orders.",
        "manual_order_not_found": "Manual order was not found in this restaurant.",
        "manual_order_invalid_cursor": "This order page is unavailable. Refresh the list.",
        "manual_order_unavailable": "Manual orders are temporarily unavailable."
      },
      "assignment": {
        "assignment_unauthenticated": "Your session ended. Sign in again.",
        "assignment_scope_denied": "You do not have permission to assign a Delivery Edge.",
        "assignment_not_found": "The active restaurant was not found.",
        "assignment_conflict": "The assignment changed or the Edge is unavailable. Refresh its status.",
        "assignment_invalid": "The assignment parameters are invalid.",
        "assignment_payload_too_large": "The assignment request is too large.",
        "assignment_unavailable": "Delivery Edge assignment is temporarily unavailable."
      }
    },
    "catalog": { "import": {
      "operator_unauthenticated": "Employee sign in is required.",
      "scope_denied": "You cannot review this import.",
      "resource_not_found": "Import was not found for this restaurant.",
      "invalid_payload": "Check the selected bindings and fields.",
      "revision_conflict": "The draft or menu changed. Refresh the data.",
      "import_review_blocked": "Publication is blocked by unresolved issues.",
      "import_unavailable": "Import review is temporarily unavailable."
    } },
    "integrations": {
      "revision_conflict": "Callback settings changed. Refresh the data.",
      "invalid_payload": "Check the callback address and signing key.",
      "resource_not_found": "Integration was not found.",
      "license_entitlement_required": "Cloud subscription is unavailable.",
      "scope_denied": "You cannot configure this integration.",
      "ingress_unavailable": "Integration settings are temporarily unavailable."
    },
    "unknown": "An unexpected error occurred.",
    "validation": "Request data did not pass validation.",
    "notFound": "The requested resource was not found.",
    "conflict": "State conflict. Refresh data and try again.",
    "rateLimited": "Too many requests. Try again later.",
    "server": "Service is temporarily unavailable. Try again later.",
    "detailRedacted": "[hidden for security]",
    "network": {
      "unavailable": "Network connection is unavailable.",
      "timeout": "Server response timed out."
    },
    "response": {
      "invalid": "The service returned an unexpected response format."
    },
    "recipe": {
      "draftConflict": "The draft changed in another window. Reload the version and retry.",
      "workingVersionExists": "The item already has a working recipe version.",
      "activeVersionChanged": "The effective version changed. Reload the data and retry.",
      "cycle": "Cycle detected: the recipe references itself through a nested semi-finished item.",
      "componentDuplicate": "The component is listed twice.",
      "componentForbidden": "Component or composition line is not allowed.",
      "versionMissing": "Recipe version not found.",
      "yieldInvalid": "Recipe yield is invalid.",
      "yieldUnitMismatch": "The recipe yield unit must match the item unit.",
      "unitConversionMissing": "No unit conversion rule for this item.",
      "costBasisMissing": "Cost is partial: some stock items have no valuation.",
      "reviewStateConflict": "The version is already in a different review state.",
      "effectiveDateRequired": "The effective business day is not set.",
      "effectiveDateFuture": "A future effective date is not supported.",
      "replayEnqueueFailed": "Unable to queue the inventory recalculation. Retry later.",
      "nestedVersionMissing": "The nested semi-finished item has no version applicable on the selected business day.",
      "explosionUnavailable": "The explosion is temporarily unavailable: composition is saved, cost is not calculated.",
      "validation": "Recipe data did not pass validation."
    },
    "license": {
      "unavailable": "License Server is unavailable, cached state is used.",
      "authRejected": "License Server rejected this Cloud access key. Contact the server administrator.",
      "refreshRateLimited": "License refresh is available no more than once per minute.",
      "entitlementRequired": "This section is not included in the current license."
    },
    "employee": {
      "restoreForbidden": "You do not have permission to restore this employee from the archive.",
      "validation": "Employee data did not pass validation."
    }
  },
  "printers": {
    "conflicts": {
      "title": "Printer setting conflicts",
      "revisions": "Edge edited revision {{base}}, while Cloud is already at revision {{cloud}}.",
      "chooseCloud": "Choose Cloud",
      "chooseEdge": "Choose Edge",
      "explicitMerge": "Save explicit merge",
      "resolved": "Conflict resolved"
    },
    "pageTitle": "Restaurant printers",
    "pageDescription": "Cloud-owned ESC/POS printers for the selected restaurant. Changes are delivered to Edge automatically through the mastersync printers stream.",
    "close": "Close",
    "errorRequired": "This field is required",
    "columns": {
      "name": "Name",
      "connection": "Connection",
      "documentTypes": "Documents",
      "status": "Status"
    },
    "listTitle": "Printers",
    "editorTitle": "Printer",
    "newPrinter": "New printer",
    "savePrinter": "Save",
    "deactivate": "Deactivate",
    "empty": "No printers found",
    "selectPrompt": "Select a printer to edit",
    "activeBadge": "active",
    "inactiveBadge": "deactivated",
    "saved": "Printer saved",
    "deactivated": "Printer deactivated",
    "errorSave": "Unable to save printer",
    "restaurantRequiredTitle": "Select a restaurant",
    "restaurantRequiredBody": "Printers belong to a restaurant. Select one in the sidebar.",
    "confirmDeactivateTitle": "Deactivate this printer?",
    "confirmDeactivateBody": "The printer will stop receiving print jobs. This action cannot be undone — you would need to create the printer again.",
    "form": {
      "name": "Printer name",
      "type": "Connection type",
      "address": "Address (IP or device path)",
      "port": "Port (TCP)",
      "documentTypes": "Document types",
      "codepage": "Encoding",
      "cpl": "Characters per line (CPL)",
      "paperCutType": "Cut type"
    },
    "types": {
      "tcp": "TCP/IP",
      "usb": "USB"
    },
    "codepages": {
      "default": "CP437 (default)",
      "cp437": "CP437 (USA/West Europe)",
      "cp866": "CP866 (Cyrillic)"
    },
    "paperCuts": {
      "partial": "Partial",
      "full": "Full"
    },
    "documentTypes": {
      "precheck": "Precheck",
      "check_nonfiscal": "Non-fiscal check",
      "ticket": "Ticket",
      "kitchen_service": "Kitchen order",
      "report": "Report",
      "cash_in_out": "Cash in/out",
      "acceptance": "Receiving"
    }
  },
  "telegram": {
    "pageTitle": "Telegram reports",
    "pageDescription": "Sends cash-session close reports through Telegram to employees who have a configured Telegram login and access to this restaurant.",
    "save": "Save",
    "saved": "Settings saved",
    "form": {
      "isEnabled": "Enable reporting",
      "botToken": "Bot token",
      "botTokenPlaceholder": "Token from @BotFather",
      "botTokenConfiguredPlaceholder": "Token configured - leave blank to keep it unchanged",
      "botTokenConfiguredHint": "The saved token is never displayed again. Enter a new value only to replace it.",
      "botTokenMissingHint": "No token is configured. Reports cannot be delivered until one is provided.",
      "messageTemplate": "Message template",
      "messageTemplatePlaceholder": "Leave empty to use the default template",
      "messageTemplateHint": "Available placeholders: {{.RestaurantName}}, {{.SalesPointName}}, {{.SalesPointID}}, {{.BusinessDateLocal}}, {{.OpenedAtLocal}}, {{.ClosedAtLocal}}, {{.GrossAmount}}, {{.RefundAmount}}, {{.NetAmount}}, {{.CheckCount}}, {{.ExpectedCashAmount}}, {{.ActualCashAmount}}, {{.VarianceAmount}}, {{.Currency}}, {{.Incomplete}}."
    }
  },
  "references": {
    "pageTitle": "References",
    "pageDescription": "Cloud system references: currencies, measurement units, and timezones available in the interface.",
    "blockedTitle": "References are unavailable",
    "blockedDescription": "Currencies or measurement units could not be loaded. Retry the request.",
    "tabs": {
      "currencies": "Currencies",
      "measurementUnits": "Measurement units",
      "tags": "Preparation places",
      "analyticsCategories": "Tags",
      "numerators": "Numbering",
      "timezones": "Timezones",
      "deliveryCancelReasons": "Cancel reasons"
    },
    "columns": {
      "actions": "Actions"
    },
    "status": {
      "active": "active",
      "inactive": "inactive"
    },
    "actions": {
      "retry": "Retry",
      "create": "Create",
      "save": "Save",
      "cancel": "Cancel",
      "close": "Close",
      "deactivate": "Deactivate"
    },
    "toast": {
      "currencyCreated": "Currency created",
      "currencyUpdated": "Currency updated",
      "currencyDeactivated": "Currency deactivated",
      "measurementUnitCreated": "Measurement unit created",
      "tagCreated": "Preparation place created",
      "tagUpdated": "Preparation place updated",
      "analyticsCategoryCreated": "Tag created",
      "analyticsCategoryUpdated": "Tag updated",
      "numeratorCreated": "Numbering template created",
      "numeratorUpdated": "Numbering template updated"
    },
    "currency": {
      "title": "Currency directory",
      "description": "Cloud-level money-formatting profiles delivered to Edge through mastersync.",
      "emptyTitle": "No currencies found",
      "emptyDescription": "Create the first currency profile so it can be selected for a restaurant.",
      "preview": "Amount preview",
      "identityImmutable": "Alpha code and numeric code cannot be changed after creation.",
      "columns": {
        "alphaCode": "Alpha code",
        "numericCode": "Numeric code",
        "name": "Name",
        "locale": "Locale",
        "preview": "Preview",
        "status": "Status"
      },
      "actions": {
        "create": "New currency",
        "edit": "Edit currency {code}"
      },
      "modal": {
        "createTitle": "New currency",
        "editTitle": "Edit currency"
      },
      "confirmDeactivateTitle": "Deactivate currency?",
      "confirmDeactivateBody": "The currency will no longer be available for new restaurant assignments. Existing history is preserved.",
      "form": {
        "alphaCode": "Alpha code",
        "numericCode": "Numeric code",
        "displayName": "Name",
        "symbol": "Symbol",
        "minorUnitDigits": "Decimal digits",
        "locale": "Locale",
        "currBasicName": "Major unit",
        "currAddName": "Minor unit",
        "showAdd": "Show minor unit",
        "showCurrencyBasicName": "Show major unit"
      }
    },
    "measurementUnits": {
      "title": "Measurement units",
      "description": "Cloud-level reference used by catalog fields. System records are read-only; custom codes can be added.",
      "emptyTitle": "No measurement units found",
      "emptyDescription": "Add a custom measurement unit or verify the standard Cloud seed.",
      "system": "System",
      "custom": "Custom",
      "columns": {
        "code": "Code",
        "source": "Source",
        "status": "Status",
        "version": "Version"
      },
      "actions": {
        "create": "New unit"
      },
      "modal": {
        "createTitle": "New measurement unit"
      },
      "form": {
        "code": "Code",
        "codeHint": "The code is stored in Cloud and used by catalog selectors."
      }
    },
    "tags": {
      "title": "Preparation place directory",
      "description": "Tenant-level values for kitchen and consumption routing, and for entrance/ticket sections.",
      "emptyTitle": "No preparation places found",
      "emptyDescription": "Create the first preparation place before using it in catalog and section workflows.",
      "columns": {
        "name": "Name",
        "code": "Code",
        "status": "Status"
      },
      "actions": {
        "create": "New preparation place",
        "edit": "Edit preparation place {name}"
      },
      "modal": {
        "createTitle": "New preparation place",
        "editTitle": "Edit preparation place"
      },
      "form": {
        "name": "Name",
        "code": "Code",
        "status": "Status"
      }
    },
    "analyticsCategories": {
      "title": "Tags",
      "description": "Tenant-level directory for the financial tag: used on catalog items, sales points, and payment methods.",
      "emptyTitle": "No tags found",
      "emptyDescription": "Create the first tag before selecting it on catalog items, sales points, or payment methods.",
      "columns": {
        "name": "Tag",
        "code": "Code",
        "status": "Status"
      },
      "actions": {
        "create": "New tag",
        "edit": "Edit tag {name}"
      },
      "modal": {
        "createTitle": "New tag",
        "editTitle": "Edit tag"
      },
      "form": {
        "name": "Name",
        "code": "Code",
        "status": "Status"
      }
    },
    "timezones": {
      "title": "Timezones",
      "description": "Read-only server directory. Each entry groups IANA zones with the same UTC offset; zones that observe daylight saving time are separate entries. Restaurants store the IANA name.",
      "empty": "No timezones found",
      "noDst": "No",
      "columns": {
        "offset": "Standard offset",
        "dst": "Daylight saving",
        "primary": "Primary name",
        "aliases": "Additional names"
      }
    },
    "numerators": {
      "title": "SKU/document numbering",
      "description": "SKU and number templates by record type. The global template applies when a restaurant has no override.",
      "globalScope": "global",
      "emptyTitle": "No numbering templates found",
      "emptyDescription": "Create a global template for an entity kind so SKU/numbers are generated automatically.",
      "columns": {
        "targetType": "Entity kind",
        "scope": "Restaurant",
        "template": "Template",
        "resetPolicy": "Counter reset",
        "blocks": "Number block",
        "status": "Status"
      },
      "blocksValue": "{size} numbers, threshold {low}",
      "resetPolicies": {
        "never": "never",
        "yearly": "yearly",
        "monthly": "monthly"
      },
      "actions": {
        "create": "New template",
        "edit": "Edit template {targetType}"
      },
      "modal": {
        "createTitle": "New numbering template",
        "editTitle": "Edit numbering template"
      },
      "form": {
        "targetType": "Entity kind",
        "restaurantId": "Restaurant ID (override)",
        "restaurantIdHint": "Leave blank for the global default.",
        "template": "Template",
        financeCounter: 'Use exactly one {SEQ:N} counter, where N is 1–9. Shorten templates that are too long.',
        financeTemplate: 'Yearly reset requires {YYYY}; monthly reset requires {YYYY} and {MM}. Restaurant and type tokens are unavailable.',
          "templateHint": "Placeholders: {SEQ:N} — zero-padded counter to N digits (required), {YYYY}/{YY}/{MM} — issue date, {RESTAURANT} — restaurant ID. Any other text is kept as-is, e.g. DISH-{SEQ:5}.",
        "templateHintDelivery": "Placeholders: {SEQ:N} — the only counter (the short number is taken from its value), {RID2} — the second UUID group of the restaurant, {TYPE} — D for delivery and P for pickup, {YYYY}/{YY}/{MM} — date in the restaurant time zone, {RESTAURANT} — restaurant ID. Example: {RID2}-{TYPE}-{SEQ:5}.",
        "singleCounter": "A delivery order template needs exactly one {SEQ:N} counter.",
        "blockSize": "Block size",
        "blockSizeHint": "How many consecutive numbers Cloud allocates to a till server at a time (1–100000).",
        "blockSizeInvalid": "A whole number from 1 to 100000.",
        "blockLowWater": "Block request threshold",
        "blockLowWaterHint": "At or below this remainder the till server asks for the next block.",
        "lowWaterInvalid": "A whole number from 0 to the block size.",
        "resetPolicy": "Counter reset",
        "active": "Active"
      },
      "preview": {
        "title": "Number example",
        "orderType": "Order type",
        "restaurant": "Restaurant for the example",
        "pickRestaurant": "Select a restaurant",
        "restaurantRequired": "Select a restaurant to see an example: the {RID2} token and the time zone come from it.",
        "typeDelivery": "Delivery (D)",
        "typePickup": "Pickup (P)",
        "short": "short number",
        "empty": "Enter a template with a {SEQ:N} counter to see an example.",
        "failed": "Could not build the example. Check the template.",
        "note": "The example is computed on the server in the restaurant time zone and matches the number a till server will issue. Issued blocks keep their previous template: an order number never changes after it is issued."
      }
    }
  },
  "paymentMethods": {
    "pageTitle": "Payment methods",
    "pageDescription": "Tenant-wide directory of managed payment methods. Built-in cash, card and other stay on Edge. Enabling a method for a specific restaurant is configured separately.",
    "directoryTitle": "Payment methods",
    "directoryDescription": "Managed method codes are delivered to Edge, but payment acceptance and processor capture do not happen here. Select a restaurant in the sidebar to enable methods for it.",
    "directoryDescriptionWithRestaurant": "Managed method codes are delivered to Edge, but payment acceptance and processor capture do not happen here. Toggle the methods enabled for the selected restaurant.",
    "enabled": "active",
    "disabled": "archived",
    "blockedTitle": "Payment methods are unavailable",
    "blockedDescription": "Could not load the payment method directory. Retry the request.",
    "emptyTitle": "No managed payment methods yet",
    "emptyDescription": "Add a method if the tenant needs an option beyond built-in cash, card, and other.",
    "codeImmutable": "The method code cannot be changed after creation.",
    "codeHint": "Only lowercase Latin letters, digits, and underscores are allowed.",
    "providerUnavailable": "This method requires a processor provider and is unavailable for Edge capture until a processor implementation exists.",
    "providerRequired": "Provider required",
    "columns": {
      "name": "Name",
      "code": "Code",
      "kind": "Kind",
      "cashDrawer": "Cash drawer",
      "provider": "Provider",
      "status": "Status",
      "restaurantEnabled": "Enabled for restaurant",
      "actions": "Actions"
    },
    "labels": {
      "yes": "yes",
      "no": "no"
    },
    "actions": {
      "create": "New method",
      "edit": "Edit method {name}",
      "retry": "Retry",
      "save": "Save",
      "cancel": "Cancel",
      "close": "Close",
      "archive": "Archive"
    },
    "modal": {
      "createTitle": "New payment method",
      "editTitle": "Edit payment method"
    },
    "confirmArchiveTitle": "Archive payment method?",
    "confirmArchiveBody": "The method will be unavailable for new payments but remains available for historical classification.",
    "toast": {
      "created": "Payment method created",
      "updated": "Payment method updated",
      "archived": "Payment method archived"
    },
    "validation": {
      "invalidCode": "Use only [a-z0-9_].",
      "reservedCode": "cash, card, and other are reserved by built-in Edge methods."
    },
    "kinds": {
      "cash": "Cash",
      "card": "Card",
      "other": "Other"
    },
    "form": {
      "code": "Code",
      "name": "Name",
      "kind": "Kind",
      "sortOrder": "Sort order",
      "accountingTag": "Tag",
      "providerId": "Provider ID",
      "affectsCashDrawer": "Affects cash drawer",
      "requiresProvider": "Requires provider"
    }
  },
  "suppliers": {
    "pageTitle": "Suppliers",
    "pageDescription": "Tenant-wide supplier directory and their purchase price history. Suppliers are referenced from purchase documents of any restaurant instead of free text.",
    "blockedTitle": "Suppliers are unavailable",
    "blockedDescription": "Could not load the supplier directory. Retry the request.",
    "directoryTitle": "Suppliers",
    "directoryDescription": "An archived supplier is unavailable for new purchase documents but remains in document history.",
    "emptyTitle": "No suppliers yet",
    "emptyDescription": "Add a supplier to reference it from purchase documents instead of free text.",
    "columns": { "name": "Name", "contact": "Contact", "taxId": "Tax ID", "status": "Status", "actions": "Actions" },
    "actions": { "create": "New supplier", "edit": "Edit supplier {name}", "retry": "Retry", "save": "Save", "cancel": "Cancel", "close": "Close", "archive": "Archive" },
    "modal": { "createTitle": "New supplier", "editTitle": "Supplier" },
    "tabs": { "card": "Card", "priceList": "Price list" },
    "confirmArchiveTitle": "Archive this supplier?",
    "confirmArchiveBody": "The supplier will be unavailable for new purchase documents. Historical documents and the price list journal remain intact.",
    "toast": { "created": "Supplier created", "updated": "Supplier updated", "archived": "Supplier archived" },
    "form": {
      "name": "Name", "legalName": "Legal name", "taxId": "Tax ID",
      "contactName": "Contact name", "contactPhone": "Phone", "contactEmail": "Email", "notes": "Notes"
    },
    "priceList": {
      "immutableHint": "The price list is a history journal: a price change adds a new row, existing rows are never edited or removed.",
      "emptyTitle": "No price rows yet",
      "emptyDescription": "Add the first row to start this supplier's purchase price journal.",
      "columns": { "effectiveDate": "Price date", "item": "Item", "unit": "Unit", "price": "Price", "currency": "Currency" },
      "form": {
        "item": "Catalog item", "itemPlaceholder": "Search an item by name or SKU", "itemSearchEmpty": "No items found.",
        "currency": "Currency", "currencyPlaceholder": "Select a currency",
        "price": "Unit price", "effectiveDate": "Price date", "add": "Add row"
      },
      "errors": {
 "required": "Select an item, unit, and date.", "currencyRequired": "Select a currency.", "priceInvalid": "Enter a non-negative price." }
    }
  },
  "inventory": {
    "title": "Inventory accounting",
    "subtitle": "Documents, balances, and safe costing diagnostics. Only the Cloud Inventory Worker creates ledger state.",
    "create": "New document",
    "refresh": "Refresh",
    "loading": "Loading inventory data…",
    "loadError": "Unable to load inventory data.",
    "actionError": "Unable to complete the document action.",
    "validationError": "Check the required document fields and warehouses.",
    "noPermission": "You do not have inventory view permission.",
    "failedJobs": "Recalculation jobs failed: {count}",
    "readiness": {
      "title": "Sales inventory consumption is not configured",
      "description": "Without a fully configured kitchen workshop, sale inventory events will fail. There is no fallback to another warehouse.",
      "workshop": "An active kitchen workshop exists",
      "warehouse": "A warehouse is linked to the active workshop",
      "preparationPlace": "The same workshop has a preparation place",
      "hint": "Configure the workshop under “Sales points and sections”, then assign its preparation place to catalog items prepared there."
    },
    "tabs": {
      "documents": "Documents",
      "costing": "Valuation",
      "movements": "Movements",
      "problems": "Problems",
      "warehouses": "Warehouses",
      "recipes": "Recipes"
    },
    "selectWarehouse": "Select warehouse",
    "destinationWarehouse": "Destination warehouse",
    "catalogItemId": "Catalog item ID",
    "quantity": "Quantity",
    "unit": "Unit",
    "unitCost": "Unit cost, minor",
    "saveUnposted": "Create unposted document",
    "allStatuses": "All statuses",
    "allTypes": "All types",
    "emptyDocuments": "No documents found.",
    "documentTypes": {
      "PURCHASE": "Purchase receipt",
      "WASTE": "Waste act",
      "INVENTORY_COUNT": "Inventory count",
      "TRANSFER": "Transfer",
      "SALE": "Sale act",
      "RETURN": "Return",
      "PRODUCTION": "Production"
    },
    "statuses": {
      "unposted": "Unposted",
      "posted": "Posted",
      "deleted": "Deleted"
    },
    "origins": {
      "edge": "Edge",
      "cloud": "Cloud",
      "system": "System"
    },
    "approvals": {
      "none": "Not approved",
      "approved": "Approved",
      "system": "System approved"
    },
    "documents": {
      "emptyFiltered": "No documents match the current filters.",
      "emptyValue": "—",
      "open": "Open document",
      "noSelectionTitle": "No document selected",
      "form": {
        "createAction": "New document",
        "editAction": "Edit",
        "createTitle": "New inventory document",
        "editTitle": "Edit inventory document",
        "chooseTypeHint": "Choose a manual document type to open its specialized form.",
        "chooseAnotherType": "Choose another type",
        "closeAria": "Close document form",
        "cancel": "Cancel",
        "createSubmit": "Create unposted document",
        "editSubmit": "Save changes",
        "saving": "Saving…",
        "sourceWarehouse": "Source warehouse",
        "selectDestination": "Select destination warehouse",
        "supplierName": "Supplier",
        "supplierPlaceholder": "Search a supplier by name",
        "supplierCreate": "Create a new supplier",
        "supplierSearchEmpty": "No suppliers found. Type a name to create one.",
        "externalNumber": "External number",
        "externalNumberGenerating": "Generating…",
        "externalNumberGeneratedHint": "Assigned automatically by the numerator; you can type it manually or generate a new one.",
        "externalNumberGenerationError": "Could not get a number. Click the button next to the field to retry.",
        "externalNumberRegenerate": "Generate a new number",
        "externalDate": "External document date",
        "currency": "Currency",
        "currencyRestaurantHint": "Restaurant currency, not editable.",
        "reasonCode": "Reason code",
        "reasonCodeHint": "Enter an operational reason code. There is no authoritative reason directory yet.",
        "reasonText": "Reason comment",
        "linesTitle": "Document lines",
        "linesHint": "Choose an item by name or SKU; manual UUID entry is not required.",
        "countedQuantity": "Counted quantity",
        "unitCostMajor": "Unit cost",
        "lineTotal": "Line total",
        "rowActions": "Actions",
        "itemSearchPlaceholder": "Search by name or SKU",
        "itemPickerAria": "Item in line {number}",
        "quantityAria": "Quantity in line {number}",
        "unitCostAria": "Unit cost in line {number}",
        "removeLineAria": "Remove line {number}",
        "selectItem": "Select item",
        "addLine": "Add line",
        "noEligibleItems": "No eligible stock items",
        "noEligibleItemsHint": "Archived, service, and non-inventory items are excluded from manual documents.",
        "noActiveWarehouses": "No active warehouses",
        "noActiveWarehousesHint": "An active warehouse in the current restaurant is required to create or edit a document.",
        "loadError": "Unable to load form data. The document draft was not submitted.",
        "retryLoad": "Retry loading",
        "submitError": "Unable to save the document. Check the data and try again.",
        "conflictError": "The document changed after this form was opened. Your draft is preserved; reload the current revision before submitting again.",
        "reloadDocument": "Reload document",
        "approvalResetTitle": "Reset active approval?",
        "approvalResetDescription": "Saving creates a new document revision. The active approval of the current revision will be reset, while its history remains available.",
        "approvalResetConfirm": "Save and reset approval",
        "toastCreated": "Inventory document created",
        "toastUpdated": "Changes saved as a new revision",
        "typeDescriptions": {
          "PURCHASE": "Receive supplier goods with purchase cost and currency.",
          "WASTE": "Write off stock items with a required reason code.",
          "INVENTORY_COUNT": "Record physically counted stock, including a zero quantity.",
          "TRANSFER": "Move stock between two active warehouses in one restaurant."
        },
        "errors": {
          "warehouseRequired": "Select an active warehouse.",
          "destinationRequired": "Select a destination warehouse.",
          "warehousesDifferent": "Source and destination warehouses must be different.",
          "businessDateRequired": "Select a business date.",
          "supplierRequired": "Select a supplier from the directory.",
          "reasonCodeRequired": "Enter a waste reason code.",
          "linesRequired": "Add at least one document line.",
          "itemRequired": "Select a catalog item.",
          "quantityPositive": "Enter a decimal quantity greater than zero.",
          "quantityNonNegative": "Enter a decimal quantity of zero or greater.",
          "unitRequired": "Enter a unit code.",
          "unitCostInvalid": "Enter a non-negative cost with the supported decimal precision."
        }
      },
      "columns": {
        "date": "Date",
        "type": "Type",
        "context": "Context",
        "warehouse": "Warehouse",
        "origin": "Origin",
        "approval": "Approval",
        "status": "Status",
        "action": "Open"
      },
      "filters": {
        "search": "Search current page",
        "searchPlaceholder": "Number, ID, supplier, or reason",
        "searchScope": "Search applies only to the loaded document page.",
        "type": "Filter by type",
        "status": "Filter by status",
        "warehouse": "Filter by warehouse",
        "allWarehouses": "All warehouses",
        "reset": "Reset"
      },
      "pagination": {
        "previous": "Previous page",
        "next": "Next page",
        "range": "Showing {from}–{to}"
      },
      "summary": {
        "businessDate": "Business date",
        "occurredAt": "Event time",
        "revision": "Revision",
        "supplier": "Supplier",
        "reason": "Reason"
      },
      "detailTabs": {
        "lines": "Lines",
        "ledger": "Movements",
        "history": "History"
      },
      "lines": {
        "emptyTitle": "No document lines",
        "emptyDescription": "The backend returned a header without source lines.",
        "number": "#",
        "item": "Item",
        "cost": "Amount minor"
      },
      "ledger": {
        "emptyTitle": "No movements",
        "emptyDescription": "An unposted document has not created stock ledger rows yet.",
        "movement": "Movement"
      },
      "history": {
        "emptyTitle": "No posting history",
        "emptyDescription": "Forward/reversal cycles will appear after posting.",
        "cycle": "Cycle {number}",
        "ledgerRows": "Ledger rows",
        "actor": "Actor",
        "system": "System",
        "reversal": "Reversal of cycle"
      },
      "technical": {
        "title": "Technical details"
      }
    },
    "selectDocument": "Select a document to inspect its lines and source.",
    "origin": "Origin",
    "warehouse": "Warehouse",
    "sourceEvent": "Source event",
    "sourceAggregate": "Source aggregate",
    "check": "Check",
    "kitchenSection": "Kitchen workshop",
    "recipeSnapshot": "Recipe snapshot",
    "recipeYield": "Yield",
    "contentHash": "Content hash",
    "lines": "Document lines",
    "approve": "Approve",
    "post": "Post",
    "unpost": "Unpost",
    "delete": "Delete",
    "confirmUnpost": "Unpost this document? Reversal ledger rows will be created.",
    "confirmDelete": "Delete this unposted document? It will be soft-deleted.",
    "postingCycles": "Posting cycles: {count}",
    "balance": "Balance",
    "costingStatus": "Costing status",
    "costUnknown": "No data",
    "costUnknownHint": "Cost is not confirmed; profit and margin are unavailable",
    "averageCost": "Average cost, minor",
    "recalculationJobs": "Recalculation jobs",
    "emptyJobs": "No recalculation jobs.",
    "movements": {
      "emptyTitle": "No movements",
      "emptyDescription": "No movements match the selected filters.",
      "filters": {
        "dateFrom": "Date from",
        "dateTo": "Date to"
      },
      "columns": {
        "document": "Source document"
      }
    },
    "warehouses": {
      "title": "Restaurant warehouses",
      "summary": "Active: {active} · Total: {total}",
      "create": "Create warehouse",
      "createTitle": "New warehouse",
      "rename": "Rename",
      "renameTitle": "Rename warehouse",
      "save": "Save",
      "cancel": "Cancel",
      "archive": "Archive",
      "archiveTitle": "Archive warehouse?",
      "archiveDescription": "“{name}” will no longer be available for new operations. Document and movement history will be preserved.",
      "makeDefault": "Make default",
      "name": "Name",
      "default": "Default",
      "defaultYes": "Default",
      "defaultNo": "No",
      "status": "Status",
      "actions": "Actions",
      "active": "Active",
      "archived": "Archived",
      "readOnly": "You can view warehouses. Warehouse management permission is required to make changes.",
      "empty": "No warehouses yet",
      "emptyManageHint": "Create the restaurant’s first warehouse. It will automatically become active and default.",
      "emptyReadOnlyHint": "Ask an employee with warehouse management permission.",
      "defaultHint": "The default warehouse cannot be archived. Assign another active warehouse as default first.",
      "createAsDefault": "Make default",
      "firstIsDefault": "The first warehouse of a restaurant is always the default.",
      "currentIsDefault": "To change the default warehouse, assign another active warehouse as default."
    },
    "problems": {
      "title": "Inventory processing failures",
      "description": "Safe diagnostics for queue events and documents that the Cloud Inventory Worker could not process.",
      "empty": "No inventory processing failures.",
      "source": "Source",
      "event": "Event",
      "reason": "Reason",
      "attempts": "Attempts",
      "failedAt": "Last failure",
      "sources": {
        "event_queue": "Event queue",
        "document_processing": "Document processing"
      }
    },
    "processing": {
      "failed": "The inventory event could not be processed. Technical investigation is required.",
      "validation_failed": "The inventory event was rejected because its data is invalid.",
      "sale_kitchen_section_missing": "The sale has no active kitchen workshop with a warehouse.",
      "recipe_cycle": "A cyclic recipe dependency was detected.",
      "recipe_nested_version_missing": "A nested recipe has no applicable version.",
      "recipe_unit_conversion_missing": "No ingredient unit conversion rule is configured.",
      "recipe_root_unit_mismatch": "The sale unit does not match the recipe yield unit.",
      "recipe_yield_invalid": "The recipe yield is invalid.",
      "recipe_component_forbidden": "The recipe component cannot be used for inventory consumption."
    },
    "recipes": {
      "loadError": "Unable to load recipes.",
      "referencesError": "Could not load the catalog or measurement units. Refresh or try creating the recipe again.",
      "savedRefreshError": "Draft saved. The recipe list could not be refreshed. Refresh the data.",
      "saveConflict": "The recipe was changed by another action. Refresh the version before saving.",
      "actionError": "Unable to complete the recipe action.",
      "noPermission": "No permission to view recipes.",
      "noPermissionHint": "Access is granted by a role with the recipe view permission.",
      "search": "Search by item or SKU",
      "allStates": "All states",
      "empty": "No recipes found.",
      "emptyHint": "The restaurant catalog has no dishes or semi-finished items that need a recipe yet.",
      "emptyFiltered": "Nothing matches the filter.",
      "emptyFilteredHint": "Change the search or state to see other items.",
      "owner": "Item",
      "kind": "Type",
      "current": "Current version",
      "working": "Working",
      "yield": "Yield",
      "updated": "Updated",
      "versions": "Versions",
      "action": "Action",
      "noCurrent": "No current version",
      "noWorking": "None",
      "noEffectiveDate": "No effective date",
      "open": "Open",
      "openWorking": "Open working",
      "createDraft": "Create draft",
      "newDraftFrom": "New draft from this version",
      "save": "Save draft",
      "close": "Close",
      "cancel": "Cancel",
      "editorTitle": "Recipe",
      "versionSelector": "Version",
      "name": "Recipe name",
      "nameOptionalHint": "Optional. If left blank, the catalog item name is used.",
      "selectUnit": "Unit",
      "selectComponent": "Select a component",
      "searchComponent": "Find a component by name or SKU",
      "componentSearchEmpty": "No matching components.",
      "createComponent": "Create catalog item",
      "createComponentTitle": "New catalog item",
      "createComponentName": "Name",
      "createComponentSku": "SKU",
      "createComponentKind": "Item type",
      "createComponentKindGood": "Goods",
      "createComponentBaseUnit": "Base unit",
      "createComponentBaseWeight": "Base unit weight, g",
      "createComponentBaseWeightHint": "Used for the reference batch output weight.",
      "createComponentBaseWeightInvalid": "Enter a positive number with up to 6 decimal places.",
      "createComponentSave": "Create",
      "createComponentError": "Unable to create the catalog item.",
      "component": "Component",
      "equivalentQuantity": "Equivalent quantity in multiple and base units",
      "addLine": "Add line",
      "removeLine": "Remove line",
      "rowActions": "Actions",
      "emptyLines": "This recipe has no composition lines yet.",
      "lineCost": "Line cost",
      "contribution": "Cost contribution",
      "costPreviewCaption": "Authoritative component costing from the inventory preview",
      "totalCost": "Batch cost",
      "costPerYield": "Cost per yield unit",
      "costBasisIncomplete": "Cost is incomplete: not all branches have a confirmed valuation",
      "preview": "Validate",
      "submit": "Submit for review",
      "submitAfterSave": "Save the draft first — the saved state is submitted.",
      "requestChanges": "Request changes",
      "reject": "Reject",
      "approve": "Approve",
      "statusLabel": "Status",
      "statusNew": "New recipe",
      "effectiveDate": "Effective from",
      "effectiveDateHint": "The change applies to the whole selected business day and can recalculate every later inventory result.",
      "revision": "Revision",
      "reason": "Comment",
      "reasonRequired": "A comment is required to request changes or reject.",
      "submittedBy": "Submitted by",
      "submittedAt": "Submitted at",
      "submitReason": "Submission comment",
      "decisionReason": "Decision comment",
      "reviewAfterSave": "Review becomes available after the draft is saved.",
      "lossHint": "Technological loss is informational: consumption and cost use the gross quantity.",
      "outputWeight": "Batch output weight",
      "outputWeightHint": "Reference value based on component base-unit weights. It does not affect consumption, stock, or costing.",
      "outputWeightIncomplete": "The calculation is incomplete: some components have no base-unit weight or the line unit differs from the base unit.",
      "gramsShort": "g",
      "explosionEmpty": "The explosion appears after the composition is validated.",
      "explosionHint": "Stock item consumption for one full batch. Values are calculated by inventory using the versions effective on the selected business day.",
      "explosionTree": "Explosion tree",
      "explosionLeaves": "Stock items",
      "changesNoBase": "No base version selected: every line counts as added.",
      "changesNone": "No differences from the base version.",
      "changesBase": "Base version",
      "changedName": "Version name changed",
      "changedYield": "Yield changed",
      "changedEffectiveDate": "Effective date changed",
      "impactTitle": "Inventory impact",
      "impactBody": "Approval starts a sequential recalculation of dependent sales, production, waste, counts, balances and costing up to the current state.",
      "impactEffectiveDate": "Effective date",
      "impactCalculation": "Calculation state",
      "impactLeaves": "Stock items in the explosion",
      "impactPreview": "Calculate impact",
      "approvedHint": "The version is approved. Inventory recalculates in the background.",
      "replayJob": "Recalculation job",
      "dirtyFrom": "Recalculate from",
      "edgeUpdated": "Edge package updated: the version applies today.",
      "edgeUnchanged": "Edge package unchanged: the version applies in the past.",
      "calculationHint": "Inventory recalculation state of the restaurant.",
    "fullRebuild": "Recalculate inventory",
    "fullRebuildConfirm": "Start a full inventory recalculation? Status and reports will update after the background job finishes.",
    "employeeUnavailable": "Employee unavailable",
      "confirmCloseTitle": "Close without saving?",
      "confirmCloseBody": "The draft has unsaved changes. They will be lost.",
      "confirmCloseAction": "Close without saving",
      "tabs": {
        "composition": "Composition",
        "explosion": "Explosion",
        "changes": "Changes",
        "review": "Review"
      },
      "kinds": {
        "dish": "Dish",
        "semi_finished": "Semi-finished",
        "good": "Raw item",
        "service": "Service"
      },
      "roles": {
        "stock_leaf": "Stock item",
        "recipe_required": "Requires recipe",
        "non_inventory": "Non-inventory"
      },
      "componentReasons": {
        "owner": "the item itself",
        "service": "service is not allowed",
        "dish": "dish is not allowed",
        "inactive": "item is not published"
      },
      "diff": {
        "added": "Added",
        "removed": "Removed",
        "changed": "Changed",
        "lossInformational": "loss changed (informational)"
      },
      "errors": {
        "yieldInvalid": "Yield must be a positive whole number with a unit.",
        "effectiveDateRequired": "Select the effective business day.",
        "effectiveDateFuture": "A future effective date is not supported.",
        "componentRequired": "Select a component.",
        "componentDuplicate": "The component is already used.",
        "quantityInvalid": "Quantity must be a positive whole number with a unit.",
        "lossInvalid": "Loss must be a whole number between 0 and 100."
      },
      "calculation": {
        "consistent": "Inventory consistent",
        "queued": "Recalculation queued",
        "recalculating": "Recalculating",
        "failed": "Recalculation failed"
      },
      "loss": "Loss, %",
      "previewValid": "Validation passed without blocking issues.",
      "previewInvalid": "Validation issues found: {count}",
      "replayQueued": "Inventory recalculation: {status}, revision {revision}",
      "states": {
        "attention": "Needs attention",
        "draft": "Drafts",
        "review_pending": "In review",
        "active": "Active",
        "missing_active": "Missing active version"
      },
      "status": {
        "draft": "Draft",
        "review_pending": "In review",
        "active": "Active",
        "archived": "Archived"
      }
    }
  },
  "receiptTemplates": {
    "pageTitle": "Receipt templates",
    "pageDescription": "Document template editor (ReceiptLine Level 1). Changes apply to new prints immediately after saving.",
    "listTitle": "Templates",
    "editorTitle": "Template editor",
    "previewTitle": "Preview",
    "selectPrompt": "Select a template to edit",
    "newTemplate": "New template",
    "saveTemplate": "Save",
    "activate": "Apply",
    "copyTemplate": "Copy",
    "copySuffix": "copy",
    "deactivate": "Deactivate",
    "previewRefresh": "Update",
    "previewLoading": "Generating preview...",
    "previewError": "Error generating preview",
    "previewEmpty": "Enter template text for preview",
    "empty": "No templates found",
    "allTypes": "All types",
    "appliedBadge": "Applied",
    "defaultBadge": "Default",
    "systemBadge": "System",
    "systemReadOnly": "System templates can only be copied and applied",
    "tenantBadge": "Tenant",
    "restaurantBadge": "Restaurant",
    "legendTitle": "ReceiptLine legend",
    "legendVariables": "{{.field}} - value from the print context",
    "legendEach": "{each:lines}...{/each} - repeat for each list item",
    "legendIf": "{if:field}...{/if} - conditional block",
    "legendFormat": "{{.amount_minor | money}} - amount format",
    "legendQR": "{qr:size=6:...} - QR code",
    "legendCut": "{cut} - cut command",
    "form": {
      "name": "Template name",
      "description": "Description",
      "documentType": "Document type",
      "cpl": "Characters per line (CPL)",
      "content": "Template markup (ReceiptLine)",
      "printerClass": "Printer class"
    },
    "documentTypes": {
      "precheck": "Precheck",
      "check_nonfiscal": "Non-fiscal check",
      "ticket": "Ticket",
      "kitchen_service": "Kitchen order",
      "report": "Report",
      "cash_in_out": "Cash in/out",
      "acceptance": "Receiving"
    },
    "saved": "Template saved",
    "deactivated": "Template deactivated",
    "errorSave": "Unable to save template",
    "confirmDeactivateTitle": "Deactivate this template?",
    "confirmDeactivateBody": "The template will no longer be available to apply. This action cannot be undone."
  },
  "integrations": {
    "connectionsFromHub": "Aggregator connections are created by accepting a hub request in Delivery: server settings. Commission and tax policy are configured here.",
    "connectionKinds": {
      "hub": "Via hub",
      "legacy": "Legacy"
    },
    "connectionKindHints": {
      "hub": "Accepted from a hub request; it has no key of its own.",
      "legacy": "Connection with a restaurant key. Such keys are no longer accepted or issued: only revoking and disabling remain."
    },
    "title": "Delivery integrations",
    "description": "Review menu snapshots and configure outbound notifications for the selected restaurant.",
    "selectRestaurant": "Select a restaurant to manage integrations.",
    "imports": "Menu imports",
    "import": "Source snapshot",
    "chooseImport": "Select an import",
    "noImports": "No imports yet",
    "refresh": "Refresh",
    "source": "Source",
    "sourceHash": "Source SHA-256",
    "revision": "Draft revision",
    "baseRevisions": "Base menu/pricing revisions",
    "currentRevisions": "Current menu/pricing revisions",
    "currency": "Currency",
    "stale": "Base revisions are stale. Refresh them and review the decisions before publication. The source snapshot will not change.",
    "reviewedRevisions": "Reviewed menu/pricing revisions",
    "rebaseReview": "Refresh base revisions",
    "reviewRebased": "Base revisions refreshed. Review the decisions; publication requires separate confirmation.",
    "reloadReview": "Reload review",
    "reviewReloadRequired": "The command may have been saved. Reload the review before another command; it will not be retried automatically.",
    "rebaseUnsaved": "There are unsaved changes. Save them or reload the review to return to the saved decisions.",
    "matchHelp": "Choose a cash register menu item. A separate source item will use the channel price; the cash register price stays unchanged.",
    "createHelp": "Choose new or existing entities. New IDs are reserved when the review is saved.",
    "timezone": "Time zone",
    "taxInclusion": "Source tax inclusion",
    "choose": "Select",
    "inclusive": "Included in price",
    "exclusive": "Added to price",
    "decisions": "Entities and bindings",
    "issues": "Questions before publication",
    "wholeImport": "whole snapshot",
    "blocking": "blocking",
    "resolved": "resolved",
    "resolutionNote": "Enter the decision and its reason",
    "kind": { "category": "Category", "menu_item": "Menu item", "modifier_group": "Modifier group", "modifier_option": "Modifier option" },
    "action": "Action",
    "create": "Create",
    "bind": "Bind",
    "bindTo": "Existing entity",
    "name": "Name",
    "catalogKind": "Catalog type",
    "dish": "Dish",
    "good": "Good",
    "service": "Service",
    "sku": "SKU",
    "unit": "Measurement unit",
    "stockRole": "Stock role",
    "nonInventory": "No inventory tracking",
    "standaloneReviewReadOnly": "These item details are saved in the reviewed version.",
    "createStandaloneDish": "Create a dish without a catalog link",
    "standaloneApproveConfirm": "Approve the delivery items and save them for publication?",
    "standaloneApproved": "Approved for publication",
    "approveStandalone": "Approve import",
    "publishStandalone": "Publish menu",
    "publishStandaloneConfirm": "Publish the approved menu in Cloud? Compatible terminals will receive the menu during sync. Older terminals retain the previous menu. Manual sale of these imported items is currently unavailable.",
    "quarantineMode": "Publish as external quarantine item K (no stock effect; only for restaurants without an active warehouse)",
    "routingTags": "Kitchen routing tags (select one or more)",
    "taxProfile": "Tax profile",
    "runtimeStatus": "Availability",
    "available": "Available",
    "unavailable": "Unavailable",
    "hidden": "Hidden",
    "priceMinor": "Price in minor units",
    "sourcePrice": "Source price (minor units)",
    "sourceHours": "Source hours (ISO days 1–7)",
    "noSourceHours": "not provided",
    "existingPrice": "Current price (unchanged)",
    "existingAvailability": "Current Menu schedule",
    "hoursNeedDecision": "Source hours need a decision: set weekly windows or hide the item until it is configured in Menu.",
    "availabilityJSON": "Menu schedule (JSON)",
    "saveReview": "Save review",
    "reviewSaved": "Review saved",
    "approve": "Approve and publish",
    "approveConfirm": "Publish the confirmed entities and bindings in one transaction?",
    "approved": "Import published in Plice.",
    "published": "Published in Plice",
    "publicationBoundary": "Plice publication does not confirm provider publication or merchant activation.",
    "commissionTitle": "External price: commission and extraction order",
    "commissionHelp": "The price that arrives from the provider is final: tax, commission, fees and surcharges are extracted from it and do not increase the guest total. The estimated commission is visible in reports and in the order total breakdown and is not printed by default. A change applies only to new orders; a commission confirmed by the provider takes priority over the estimate.",
    "commissionChooseConnection": "Choose an integration connection above to set the settings.",
    "commissionRate": "Commission rate, %",
    "commissionBasis": "Commission calculation basis",
    "extractionOrder": "Extraction order",
    "extractionOrderHelp": "Every next component is calculated from the remainder after the previous ones. Discounts in the ordinary discounts and surcharges block are taken from the remainder at their place in the order.",
    "extractionUp": "Move up",
    "extractionDown": "Move down",
    "extractionReset": "Default order",
    "extractionBlocks": {
      "tax": "Tax",
      "commission": "Provider commission",
      "discounts_surcharges": "Ordinary discounts and surcharges (by their priority)",
      "named_fees": "Named fees (delivery auto-fee etc.)"
    },
    "commissionSave": "Save settings",
    "commissionSaved": "External price settings saved.",
    "taxPolicyTitle": "Default tax for external menu",
    "taxPolicyHelp": "A tax profile with tax included in the price is applied on external menu import to items whose tax the operator has not confirmed. Regular restaurant menu items and register orders are not changed. Without a policy such items block publication.",
    "taxPolicyProfile": "Tax profile (tax included in the price)",
    "taxPolicyNone": "Not set",
    "taxPolicyNoEligible": "No suitable profiles: a profile assigned to the restaurant with tax included in the price only is required.",
    "taxPolicySave": "Save policy",
    "taxPolicySaved": "Restaurant tax policy saved.",
    "taxDefaultOption": "Restaurant default",
    "taxDefaultOptionNone": "Restaurant default (policy not set)",
    "taxFromDefault": "Tax is applied from the restaurant default policy.",
    "computedIssue": "computed automatically",
    "computedIssues": {
      "TAX_EXCLUSIVE_SOURCE_UNSUPPORTED": "The source sends prices without tax. Such an import is not supported: prices are not recalculated and tax is never added on top of an external price. Confirm \"Included in price\" only if tax is already part of the source prices.",
      "TAX_POLICY_REQUIRED": "The item being created has no confirmed tax and there is no applicable restaurant policy. Choose a tax profile for the item or set the default policy.",
      "TAX_PROFILE_NOT_INCLUSIVE": "The item's tax profile does not fit an external price: a profile assigned to the restaurant with tax included in the price only is required.",
      "REVIEW_REFERENCES_UNAVAILABLE": "Selected data is no longer available or suitable. Check mappings, units, currency and tax. A note cannot resolve this block."
    },
    "callbackTitle": "Outbound notifications",
    "callbackHelp": "Setting an address does not enable delivery: the worker remains closed until a separate launch.",
    "connection": "Integration binding",
    "noConnections": "No bindings yet",
    "connectionDisabled": "The binding is disabled. Callback cannot be enabled.",
    "callbackURL": "HTTPS address",
    "callbackKey": "Signing key",
    "callbackNoKeys": "Signing notifications needs a key whose secret is in the server environment. Tokens issued in this section cannot sign notifications.",
    "callbackEnabled": "Enable callback after a separate worker launch",
    "callbackRevision": "Settings revision",
    "saveCallback": "Save settings",
    "callbackSaved": "Callback settings saved"
  },
  workspace: {
  "groups": {
    "work": "Work",
    "menu": "Menu",
    "warehouse": "Inventory",
    "team": "Team",
    "settings": "Settings",
    "system": "System"
  },
  "stopList": "Stop list",
  "delivery": "Delivery",
  "recipes": "Recipes",
  "suppliers": "Suppliers",
  "roles": "Roles and permissions",
  "navigation": "Cloud sections",
  "search": "Search and navigate",
  "noResults": "No results",
  "keyboardHint": "↑ ↓ Select · Enter Open · Esc Close",
  "notifications": "Notifications",
  "noNotifications": "No notifications require action.",
  "restaurantLoadError": "Could not load restaurants. Retry",
  "licenseAttention": "Review license status",
  "lightTheme": "Light theme",
  "darkTheme": "Dark theme",
  "logoutError": "Could not end the server session. Try logging out again.",
  "unsavedTitle": "Unsaved changes",
  "unsavedBody": "Continuing will discard unsaved changes.",
  "discard": "Discard and continue",
  "licenseRequired": "A license is required",
  "licenseRequiredBody": "Review your license and available modules.",
  "noAccess": "Access denied",
  "noAccessBody": "This area or restaurant is unavailable to the current user."
},

  "posBehavior": {
    "title": "POS behavior",
    "description": "Restaurant settings that Cloud and POS terminals keep in sync.",
    "kitchenPrintTiming": "When to print the kitchen ticket",
    "timings": {
      "on_add": "When an item is added",
      "on_payment_start": "When the bill is issued",
      "on_order_closed": "After full payment"
    },
    "notReported": "The POS value has not been received yet. Until it is set in Cloud, the POS uses its own value.",
    "sourceEdge": "Changed on POS {node} · {time}",
    "sourceCloud": "Changed in Cloud · {time}",
    "edgePriority": "A change made on the POS takes priority: if the POS and Cloud are changed at the same time, the POS value remains.",
    "roleLayouts": "Role-based Edge UI layout",
    "roleLayoutsHint": "After PIN login, employees immediately see the sections of their role. Employee permissions do not change.",
    "save": "Save",
    "readOnly": "Only an employee with organization management permission can change these settings."
  },
  "hubServer": {
    "description": "Server connection of the delivery hub: one token per Cloud server, hub and aggregator requests are accepted here. This section does not open order intake.",
    "subscriptionInactive": "The Cloud subscription is inactive. Viewing, switching off, rejecting, revoking and disabling remain available; enabling, issuing tokens and accepting requests require a subscription.",
    "refresh": "Refresh",
    "loadMore": "Show more",
    "created": "Created",
    "cancel": "Cancel",
    "unknownValue": "Unknown value",
    "identity": {
      "title": "Server identifier is not valid for the hub",
      "hint": "Server and network identifiers are assigned by the platform; Cloud does not replace them. Token issuance and the machine API stay unavailable until the configuration is fixed.",
      "issues": {
        "server_id_not_uuidv7": "The server identifier LICENSE_SERVER_ID is not a UUIDv7.",
        "tenant_id_not_uuidv7": "The network identifier LICENSE_TENANT_ID is not a UUIDv7.",
        "server_and_tenant_id_not_uuidv7": "The server and network identifiers LICENSE_SERVER_ID and LICENSE_TENANT_ID are not UUIDv7."
      }
    },
    "pending": {
      "description": "The result of “{action}” is unknown: no response was received. Repeat the same command — Cloud will not apply it twice — or refresh the data and decide again.",
      "retry": "Repeat the same command",
      "discard": "Refresh without repeating"
    },
    "incoming": {
      "title": "Incoming hub connections",
      "hint": "Master switch of the feature. While it is off, the hub is refused on every request; the connection, tokens and restaurant selection are kept.",
      "label": "Allow incoming hub connections",
      "enable": "Turn on incoming connections",
      "disable": "Turn off incoming connections",
      "disableTitle": "Turn off incoming connections?",
      "disableDescription": "The hub loses access immediately. The connection, tokens and restaurant selection are kept until you turn it back on."
    },
    "connections": {
      "title": "Hub connection",
      "hint": "The Cloud server connects to the hub with one token. The hub sends a request, you review restaurants and accept it.",
      "create": "Create connection",
      "limitHint": "An active connection already exists. Disable it to create a new one.",
      "enableFirst": "Turn on incoming hub connections to create a connection.",
      "emptyTitle": "No hub connections",
      "emptyDescription": "Create a connection: Cloud issues a token that you pass to the hub.",
      "unnamed": "Hub has not sent a request yet"
    },
    "connection": {
      "title": "Selected connection",
      "accept": "Accept hub request",
      "reject": "Reject request",
      "rejectDescription": "The request is rejected permanently and the token stops working. Create a new connection for another hub.",
      "disable": "Disable connection",
      "disableDescription": "The connection is disabled permanently: the hub loses access and aggregator connections through it stop working. History is kept.",
      "instance": "Hub instance",
      "contracts": "Contract versions",
      "requestedAt": "Request received",
      "decidedAt": "Decision made",
      "id": "Connection ID",
      "stateHints": {
        "awaiting_request": "Pass the token and the Cloud address to the hub. The hub will then send a connection request.",
        "pending_acceptance": "The hub sent a request. Review the available restaurants below and accept it.",
        "active": "The connection is active: the hub sees available restaurants and sends aggregator requests.",
        "rejected": "The request was rejected. The connection is closed, history is kept.",
        "disabled": "The connection is disabled. History is kept."
      }
    },
    "states": {
      "awaiting_request": "Awaiting request",
      "pending_acceptance": "Awaiting decision",
      "active": "Active",
      "rejected": "Rejected",
      "disabled": "Disabled"
    },
    "credentials": {
      "title": "Hub tokens",
      "hint": "Cloud stores only a hash and shows a token once. Planned rotation: the hub picks up the new token with the current one. Emergency: the previous token is revoked at once, the new one is shown only here.",
      "planned": "Planned rotation",
      "cancelPlanned": "Cancel planned rotation",
      "plannedSince": "Planned rotation awaits the hub since",
      "emergency": "Emergency rotation",
      "emergencyDescription": "The current token is revoked immediately and the hub loses access until it gets the new one. The new token is shown once.",
      "revoke": "Revoke token",
      "revokeDescription": "The token stops working immediately. Requests in progress are not cancelled.",
      "revokedAt": "Revoked"
    },
    "credentialStates": {
      "active": "Active",
      "pending_activation": "Awaiting first request",
      "revoked": "Revoked"
    },
    "rotationModes": {
      "initial": "Initial issue",
      "planned": "Planned rotation",
      "emergency": "Emergency rotation"
    },
    "restaurants": {
      "title": "Restaurants for the hub",
      "hint": "New restaurants become available to the hub automatically. Clear the mark to stop sharing a restaurant; its aggregator connections are suspended.",
      "available": "Available to hub",
      "include": "Share restaurant with hub",
      "exclude": "Hide restaurant from hub",
      "archived": "Archived",
      "notSent": "Not sent to the hub",
      "empty": "No restaurants."
    },
    "discoveryIssues": {
      "restaurant_id_not_uuidv7": "restaurant ID is not a UUIDv7",
      "name_invalid": "invalid name",
      "timezone_invalid": "invalid time zone",
      "currency_invalid": "invalid currency"
    },
    "bindings": {
      "title": "Aggregator connection requests",
      "hint": "The hub requests to connect an aggregator to a restaurant. Once accepted, the connection appears in the restaurant card without a separate key.",
      "accept": "Accept",
      "reject": "Reject request",
      "rejectDescription": "The request is rejected and no aggregator connection is created.",
      "providerRestaurant": "Provider shop ID",
      "namespaceUnknown": "Not provided — namespace unknown",
      "reviewNamespace": "I have reviewed the restaurant, provider, environment, account and shop ID above. This confirmation does not replace external provider verification.",
      "empty": "No requests."
    },
    "bindingStates": {
      "pending": "Awaiting decision",
      "accepted": "Accepted",
      "rejected": "Rejected"
    },
    "audit": {
      "title": "Log",
      "hint": "Operator and hub actions on the server connection, including the master switch.",
      "empty": "No entries yet.",
      "actorHub": "Hub",
      "actorEmployee": "Employee {id}",
      "viaSupport": "via platform support",
      "actions": {
        "settings_enabled": "Incoming connections turned on",
        "settings_disabled": "Incoming connections turned off",
        "connection_created": "Connection created",
        "connection_requested": "Hub sent a request",
        "connection_accepted": "Hub request accepted",
        "connection_rejected": "Hub request rejected",
        "connection_disabled": "Connection disabled",
        "credential_rotation_requested": "Planned rotation requested",
        "credential_rotation_cancelled": "Planned rotation cancelled",
        "credential_picked_up": "Hub picked up a new token",
        "credential_activated": "New token activated",
        "credential_issued": "Token issued",
        "credential_revoked": "Token revoked",
        "restaurant_excluded": "Restaurant hidden from hub",
        "restaurant_included": "Restaurant shared with hub",
        "binding_request_created": "Aggregator request received",
        "binding_request_accepted": "Aggregator request accepted",
        "binding_request_rejected": "Aggregator request rejected"
      }
    },
    "token": {
      "title": "Hub token",
      "warning": "The token is shown once and is not stored in Cloud. Copy it now and pass it to the hub together with the address. A lost token cannot be recovered — use emergency rotation.",
      "urlLabel": "Machine API address for the hub",
      "urlHint": "Make sure the hub can reach this address from the external network.",
      "tokenLabel": "Token",
      "copy": "Copy",
      "copied": "Copied",
      "copyFailed": "Copy failed. Select the value and copy it manually.",
      "saved": "I saved the token",
      "close": "Close",
      "closeTitle": "Close without saving the token?",
      "closeDescription": "The token will not be shown again. If you did not save it, an emergency rotation is required.",
      "closeConfirm": "Close and forget the token",
      "closeCancel": "Back to the token",
      "replayed": "The command had already been applied: the token was shown once and cannot be issued again. If it was not saved, use emergency rotation."
    },
    "errors": {
      "revision_conflict": "The data changed in another window. Data refreshed — repeat the action.",
      "idempotency_conflict": "This command was already applied with different data. Refresh and repeat the action.",
      "hub_connection_limit_reached": "An active hub connection already exists. Disable it to create a new one.",
      "hub_connection_state_conflict": "The action is not available in the current connection state. Refresh the data.",
      "integration_binding_duplicate": "This aggregator connection to the restaurant has already been accepted.",
      "hub_connections_disabled": "Incoming hub connections are turned off.",
      "hub_connection_pending": "The hub connection has not been accepted yet.",
      "license_entitlement_required": "The action requires an active Cloud subscription.",
      "scope_denied": "Not enough permissions for delivery server settings.",
      "ingress_unavailable": "The hub server connection is unavailable: check the server configuration or try again later.",
      "invalid_payload": "Cloud rejected the command. Refresh and repeat the action.",
      "resource_not_found": "The connection, restaurant or request was not found. Refresh the data."
    }
  },
  "restaurantWorkspace": {
  "restaurant": "Restaurant",
  "sectionsLabel": "Settings sections",
  "connected": "Connected tills",
  "saved": "Saved. Changes will be delivered to the restaurant tills.",
  "savedScope": "Saved",
  "unsaved": "Unsaved changes",
  "currencyLocked": "Currency is selected when creating the restaurant and cannot be changed.",
  "archive": "Archive",
  "archiveConfirm": "Archive the restaurant? Sales and inventory history will be retained.",
  "licenseRequired": "This section requires a licence",
  "licenseRequiredBody": "Check the active modules in Licences.",
  "noAccess": "Access denied",
  "noAccessBody": "Organization management permission is required to change these settings.",
  "alwaysEnabled": "Always enabled",
  "value": "Value",
  "enabled": "Enabled",
  "profile": "Profile",
  "otherCurrency": "Different currency",
  "assignment": "Assignment",
  "sourceRevision": "Source revision",
  "replay": "Recalculation",
  "warehouses": "Warehouses",
  "addWarehouse": "Add warehouse",
  "printersEdgeOwned": "Printers are configured at the till. Their configuration can be viewed here.",
  "templateOverrides": "Restaurant templates",
  "overrideTemplate": "Override template",
  "networkTemplatesApply": "All documents use network templates.",
  "copyNetworkTemplate": "Start from a network template",
  "recipients": "Report recipients",
  "noRecipients": "No recipients. Add Telegram to an employee with access to this restaurant.",
  "employee": "Employee",
  "role": "Role",
  "telegram": "Telegram",
  "providers": "Provider connections",
  "disableProvider": "Disable connection",
  "keyRevoked": "Revoked",
  "revokeKey": "Revoke key",
  "providerScopes": {
    "integration_read": "Read restaurant, menu and payment methods",
    "orders_read": "Read orders and events",
    "orders_write": "Create orders and price quotes",
    "orders_cancel": "Request order cancellation",
    "payments_write": "Submit payment facts",
    "fulfillment_write": "Submit fulfillment and delivery facts",
    "catalog_import": "Import aggregator menu for review",
    "orders_sync": "Synchronization diagnostics"
  },
  "keyCreated": "Created",
  "keyStorageHash": "Issued by Cloud",
  "keyStorageEnv": "Secret in server environment",
  "providerConfirm": "Access through this connection or key will be closed. Running requests are not cancelled.",
  "sections": {
    "main": "General",
    "floor": "Floor plans",
    "kitchen": "Kitchen and warehouses",
    "pos": "Tills and sales points",
    "payment": "Payment",
    "pricing": "Discounts and taxes",
    "delivery": "Delivery",
    "print": "Printing",
    "notify": "Notifications",
    "sync": "Delivery to tills"
  },
  "unitTitles": {
    "hall_section": "Waiter sections",
    "kitchen_workshop": "Kitchen workshops",
    "entrance": "Sales points and entrances"
  },
  "providerFields": {
    "service_id": "Service",
    "merchant_account_id": "Provider merchant account",
    "provider_environment": "Provider environment",
    "scopes": "Actions allowed for the hub"
  },
  "layout": {
    "x_percent": "X, %",
    "y_percent": "Y, %",
    "width_percent": "Width, %",
    "height_percent": "Height, %",
    "shape": "Shape",
    "rectangle": "Rectangle",
    "circle": "Circle",
    "rotation": "Rotation, °",
    "invalid": "Check position, size and rotation: the table must fit within the floor plan. A circle must have equal width and height.",
    "place": "Place on floor plan",
    "instructions": "Select a table. Arrow keys move it, Alt + arrows resize it, Shift uses a smaller step. Tables can be dragged.",
    "unplaced": "Not placed"
  }
},

  "ringOperations": {
  "stopList": {
    "title": "Stop list",
    "active": "Active restrictions",
    "review": "Cash register requests",
    "create": "Add restriction",
    "item": "Item",
    "reason": "Reason",
    "source": "Source",
    "updated": "Updated",
    "status": "Status",
    "assignee": "Assignee",
    "noAccess": "Organization management permission is required.",
    "search": "Search item or reason",
    "allStates": "All statuses",
    "empty": "No entries",
    "approve": "Approve",
    "requestChanges": "Request changes",
    "reject": "Reject",
    "conflict": "Conflict policy",
    "device": "Cash register server",
    "reviewedBy": "Reviewed by",
    "comment": "Review comment",
    "unassigned": "Unassigned",
    "assign": "Save assignment",
    "reasonHint": "Enter a reason to reject or request changes. After an error, reload the detail before another action.",
    "audit": "Assignment history",
    "noReason": "No comment",
    "noAudit": "No assignments yet",
    "entry": "Sales restriction",
    "quantityError": "Enter a nonnegative quantity. A saved quantity cannot be cleared.",
    "activeEntry": "Restriction is active",
    "states": {
      "pending": "Pending review",
      "approved": "Approved",
      "rejected": "Rejected",
      "changes_requested": "Changes requested"
    }
  },
  "analytics": {
    "revenue": "Revenue",
    "share": "Share"
  },
  "reports": {
    "tabs": {
      "all": "Overview",
      "sales": "Sales and settlements",
      "operations": "Refunds and cancellations",
      "kitchen": "Kitchen",
      "stock": "Stock movements"
    }
  },
  "licenses": {
    "module": "Module",
    "code": "Code",
    "identity": "License identity"
  },
  "dashboard": {
    "unavailable": "Check unavailable",
    "open": "Open section"
  },
  "suppliers": {
    "noAccess": "Suppliers and purchase prices require organization management permission.",
    "search": "Search supplier, contact or tax ID"
  },
  "delivery": {
    "title": "Delivery and pickup",
    "manual": "Manual orders",
    "external": "External orders",
    "importNoAccess": "Menu import review requires organization management permission.",
    "importEmpty": "Menu snapshots appear after receipt from a connected provider.",
    "proof": "Snapshot proof",
    "transfer": "Transfer evidence",
    "proofStates": {
      "current": "Current snapshot confirmed",
      "proven": "Confirmed",
      "missing": "Evidence missing",
      "unknown": "No data"
    },
    "recipient": "Recipient",
    "mode": "Fulfillment",
    "readyAt": "Ready at",
    "order": "Order"
  }
},
  modifierNetwork: {
    unlimited: "unlimited",
    reloadPrice: "Reload price and discard draft",

  "definitions": "Network definitions",
  "restaurant": "Assignments and prices",
  "scopeHint": "Groups and options are shared across the network. Assign a group to a restaurant and set each option price before selling it.",
  "range": "Count",
  "allGroups": "All groups",
  "assigned": "Assigned to restaurant",
  "linkedItem": "Linked catalog item",
  "noLinkedItem": "No linked item",
  "optionHint": "Each restaurant has its own option prices.",
  "price": "Price",
  "priceHint": "An option without a saved price is unavailable. You can explicitly save a zero price.",
  "priceMissing": "Price not set",
  "available": "Available for sale",
  "selectRestaurant": "Select a restaurant in the header to change assignments, prices and bindings.",
  "deletedGroup": "Group unavailable",
  "deletedTarget": "Target unavailable",
  "targetType": "Target type"
},
  catalogReview: {
  "title": "Awaiting review",
  "newItem": "New item",
  "allStatuses": "All statuses",
  "empty": "No suggestions",
  "action": "Action",
  "reason": "Reason",
  "date": "Date",
  "previous": "Previous",
  "next": "Next",
  "reviewer": "Manager",
  "comment": "Comment",
  "proposed": "Proposed changes",
  "approve": "Approve",
  "requestChanges": "Request changes",
  "reject": "Reject",
  "history": "History",
  "noHistory": "No history",
  "statuses": {
    "pending": "Awaiting decision",
    "approved": "Approved",
    "rejected": "Rejected",
    "changes_requested": "Changes requested"
  },
  "actions": {
    "create": "Create item",
    "update": "Update item"
  },
  "auditActions": {
    "assigned": "Manager assigned",
    "unassigned": "Assignment removed",
    "approved": "Approved",
    "rejected": "Rejected",
    "changes_requested": "Changes requested"
  },
  "fields": {
    "kind": "Type",
    "name": "Name",
    "sku": "SKU",
    "base_unit": "Measurement unit",
    "accounting_category": "Tag"
  }
},
  catalogBrowse: {
  "allKinds": "All types",
  "allStatuses": "All statuses",
  "expand": "Expand folder",
  "collapse": "Collapse folder"
},
  staffRing: {
  "searchRoles": "Search roles",
  "status": "Status",
  "employeeCount": "Employees",
  "editRole": "Edit role"
},
  receiptRing: {
  "search": "Search templates",
  "scope": "Scope",
  "allScopes": "All scopes",
  "state": "State",
  "inactive": "Inactive"
},
  pricingNetwork: {
  "reorderPending": "Part of the order is saved. Check and finish the move.",
  "reorderConflict": "The order changed after the move started. Reread the rules; the new state will remain unchanged.",
  "rereadOrder": "Reread order",
  "finishReorder": "Finish move",
  "minorUnits": "minor units",
  "fixedHint": "The amount is in minor units. Restaurant assignments use the precision of the restaurant currency.",
  "selectProfile": "All profiles",
  "amountKind": "Rate type",
  "percentage": "Percentage",
  "fixed": "Fixed amount"
},
  ringInventory: {
  "balances": "Balances",
  "balancesEmpty": "No balances yet",
  "recovery": "Recalculation and recovery",
  "lastMovement": "Last movement",
  "lastSuccess": "Last successful calculation",
  "affected": "Documents / items / warehouses",
  "retryTitle": "Retry recalculation?",
  "retryBody": "The job will be queued again. Balances and costing update after calculation completes. After an error, reload the list first.",
  "states": {
    "queued": "Queued",
    "running": "Running",
    "recalculating": "Recalculating",
    "completed": "Completed",
    "failed": "Failed",
    "consistent": "Current",
    "superseded": "Superseded",
    "final": "Final",
    "estimated": "Estimated",
    "frozen": "Frozen",
    "needs_recalculation": "Recalculation required",
    "posted": "Posted"
  },
  "created": "Created"
},
  referenceBrowse: {
  "family": "Unit family",
  "canonical": "Canonical unit",
  "precision": "Decimal places",
  "dimensions": {
    "mass": "Mass",
    "volume": "Volume",
    "count": "Count",
    "piece": "Count",
    "other": "Other"
  }
},
  common: {
  "yes": "Yes",
  "no": "No",
  "cancel": "Cancel",
  "save": "Save",
  "saving": "Saving…",
  "loading": "Loading…",
  "close": "Close"
},

  staffRoleFilters: {
  "parentRole": "Parent role",
  "noParent": "No parent role",
  "changeParent": "Change parent link",
  "childRoles": "Child roles",
  "selectedRoles": "Roles in table",
  "allRoles": "All roles",
  "selectRoles": "Select roles",
  "relatedRole": "Shown through a link to a selected role",
  "parentLinkHelp": "The link is used in filters. Each role has independent permissions.",
  "familyHelp": "Select a role to show it with its direct parent and child roles.",
  "storageUnavailable": "Could not save the role selection in this browser. The selection applies until the page is closed."
},

  staffAccess: {
  "allGroups": "All permission groups",
  "chooseGroup": "Permission group",
  "searchPermissions": "Find a permission",
  "matrixHelp": "Select individual permissions for the new role.",
  "inheritedHelp": "Permissions come from the role. Assign another role to change employee access.",
  "roleMatrix": "Roles and permissions matrix",
  "employeeMatrix": "Employee permissions",
  "employeeList": "Employee list",
  "employeeHelp": "Compare employee permissions here. Access changes through role assignment; individual settings are unavailable.",
  "roleHelp": "Roles are columns and permission groups are on the left. Expand a group and click a permission to save the change immediately.",
  "unsavedHelp": "There are changes. Save each changed role using the button at the end of its row.",
  "unsaved": "Not saved",
  "unsavedAssignments": "New roles have not been assigned yet. Save each changed employee row.",
  "savePermissions": "Save permissions",
  "cancelPermissions": "Cancel permission changes",
  "assignRole": "Assign role",
  "saveRole": "Save employee role",
  "cancelRole": "Cancel role assignment",
  "missingRole": "Role unavailable",
  "allowed": "Granted",
  "denied": "Not granted",
  "allAllowed": "All permissions",
  "noneAllowed": "No permissions",
  "otherPermissions": "Other preserved permissions",
  "emptyProfile": "Custom setup",
  "createHelp": "Choose a profile and adjust its permissions before creating the role.",
  "renameHelp": "Edit the name in the role header and permissions in an expanded group.",
  "editEmployeeHelp": "Edit the name, role, restaurant access or sign-in details. An empty password or PIN keeps the current access.",
  "roleInTableHelp": "Select the role in the employee form and save to apply it.",
  "groups": {
    "organization": "Entire organization",
    "cloud": "Access and settings",
    "shift": "Personal shifts",
    "cash": "Cash register",
    "sales": "Orders",
    "delivery": "Delivery and pickup",
    "guests": "Guests",
    "pricing": "Discounts and surcharges",
    "payments": "Payments and receipts",
    "print": "Printing",
    "checker": "Ticket checks",
    "kitchen": "Kitchen",
    "recipes": "Recipes",
    "inventory": "Inventory",
    "sync": "Data exchange"
  },
  "items": {
    "recipeView": "View recipes",
    "recipeEdit": "Edit recipes",
    "recipeSubmit": "Submit recipes for review",
    "recipeReview": "Review recipes",
    "orderDelete": "Delete open orders",
    "orderMenuRefresh": "Refresh menu in an open order",
    "discountRemove": "Remove a discount"
  },
  "hiddenChanges": "Changes are hidden by filters",
  "clearFilters": "Show all rows",
  "assignmentPreviewHelp": "New permissions appear after saving the role."
},
  operationsUx: {
  "tickets": "Tickets",
  "businessDay": "Business day",
  "saleRecords": "Sales records",
  "advancedFilters": "Find by shift or check identifier",
  "identifiers": "Show identifiers",
  "technical": "Technical details",
  "precheck": "Precheck",
  "salesPointScope": "Applies to sales and settlements.",
  "operationScope": "Applies only to refunds and cancellations.",
  "unknownCatalogItem": "Unnamed item",
  "averageCooking": "Average cooking time across stations",
  "activityTitle": "Daily restaurant activity",
  "activityDescription": "Sales, kitchen and stock record counts for the selected period. One record does not equal one sold item.",
  "activityEmptyTitle": "No records for this period",
  "activityEmptyDescription": "Choose another period or wait for the restaurant to send data.",
  "cookingDescription": "Cooking and serving times by station for the selected period.",
  "cookingEmptyTitle": "No cooking data",
  "cookingEmptyDescription": "Data appears after dishes are prepared and served in the restaurant.",
  "stockDescription": "Incoming, outgoing and net quantity by item. A negative value means outgoing quantity exceeds incoming quantity for this period.",
  "stockEmptyTitle": "No stock movements for this period",
  "stockEmptyDescription": "Choose another period or wait for stock data to arrive.",
  "operationDescription": "Refunds and cancellations for the selected period, with each operation’s amount and reason.",
  "operationEmptyDescription": "Choose another period or reset the filters.",
  "ticketDescription": "Ticket activations and check results by entrance for the selected period.",
  "ticketEmptyDescription": "Data appears after tickets are checked and results arrive from the restaurant."
},
  ux: {
  "networkPricingScope": "These pricing rules and taxes are shared across the restaurant group. Choose where they apply in each restaurant’s settings.",
  "refresh": "Refresh",
  "technicalDetails": "Support details",
  "orderContents": "Order contents",
  "item": "Product",
  "itemUnavailable": "Name unavailable",
  "quantity": "Quantity",
  "unitPrice": "Unit price",
  "orderTotal": "Order total",
  "orderContentsUnavailable": "Order contents have not arrived yet",
  "readOnlyOrder": "This order was created at the till. Make changes and take payment at the till.",
  "editRestaurant": "Edit main settings",
  "dashboardBlocksHelp": "Choose what to show in analytics. Changes are saved immediately.",
  "employeeUnavailable": "Employee name unavailable",
  "stopListSources": {
    "cloud": "From back office",
    "edge": "From cash register",
    "edgeReview": "From cash register, approved",
    "other": "Other source"
  },
  "numberingTargets": {
    "catalog_item_dish": "Dishes",
    "catalog_item_good": "Goods",
    "catalog_item_semi_finished": "Semi-finished products",
    "stock_document_purchase": "Purchase documents",
    "stock_document_inventory_count": "Stock counts",
    "stock_document_waste": "Write-offs",
    "stock_document_adjustment": "Stock adjustments",
    "stock_document_transfer": "Transfers",
    "finance_expense": 'Expenses',
    "delivery_order": "Delivery and pickup orders"
  },
  "restaurantUnavailable": "Restaurant unavailable"
},
};
