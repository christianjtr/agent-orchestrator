# ⚡ Technical Challenge: The Agent Orchestrator (Fast Track)

**Role:** VUE Frontend Engineer
**Approxime time:** 2 - 3 Hours
**Stack:** Vue 3 (Composition API) + TypeScript

---

## 🎯 Goal
Build a highly performant dashboard to monitor AI Agents in real-time. 
**Focus on code architecture, reactivity usage, and component design.** *Do not worry about pixel-perfect UI, just keep it tidy.*

---

## 1. The Requirements

### A. The "Mini" Simulation (Mock)
Create a simple Composable (e.g., `useAgentMock`) that simulates a WebSocket connection.
* **Agents:** **10 fixed agents** (e.g., `Agent-01` to `Agent-10`).
* **Behavior:** Every **1 second**, each agent emits an event payload containing:
    * `id`: Agent ID
    * `status`: (`active` | `idle` | `error`)
    * `data`: Random number (0-100)
    * `log`: A string message (e.g., "Processing block X...")
* **Burst Mode Button:** Add a button in the UI to toggle "High Traffic".
    * When active, change emission rate to **20ms** per agent (simulating extreme load).
    * *Challenge:* The UI must not freeze.

### B. The Dashboard
* **Agent Cards:** Display a grid of agents showing:
    * Current Status (Use colors: Green/Gray/Red).
    * Current Data Value.
    * **Requirement:** Since updates are frequent (up to 500 ops/sec total in burst), ensure efficient rendering logic.
* **Log Panel:**
    * Display the stream of log messages coming from the agents.
    * **Constraint:** To prevent memory leaks/DOM crashes, **only display the latest 50 logs** in the view.
    * Filter input: Filter logs by matching text.

### C. Technical Constraints (Crucial)
1.  **State Management:** **Do not use Pinia/Vuex.** Demonstrate how you manage shared state using Vue 3 Native Reactivity (`ref`, `reactive`, `provide/inject` or Composables).
2.  **Libraries:** Use **Tailwind CSS** (or plain CSS). No UI kits (Vuetify/Element). No charting libraries.
3.  **Docker:** The project must include a basic `Dockerfile` and `docker-compose.yml`. A development build (running `npm run dev` inside the container) is perfectly acceptable for this time limit.
4.  **Testing:** Write **one** unit test for your filtering logic or your state composable.

---

## 📦 Submission
* Private GitHub/GitLab repository link.
* **README.md** explaining:
    * How to run it (Docker instructions).
    * *Short question: If this app had to handle 5,000 agents, what strictly technical changes would you make to the frontend architecture?*

---

## 💡 Evaluation Checklist (What we look for)
* **Separation of Concerns:** Is the "business logic" (simulation) separated from the UI components?
* **Reactivity:** Do you use `computed` correctly? Do you avoid unnecessary re-renders?
* **Performance:** **Did you decouple the ingestion rate from the render rate?**
* **Seniority:** * Did you create reusable Composables? 
    * Is the TypeScript typing strict?
    * Is the Docker setup functional?