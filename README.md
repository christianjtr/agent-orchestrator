## 🤖 Agent Orchestrator Dashboard

A monitoring dashboard built with **Vue 3** and **TypeScript**, designed to provide **real-time status** and telemetry for simulated **AI agents**.

The application leverages **Docker** for deployment and uses environment variables to configure mock data intervals for development.

---

## 🧩 Main Features

* **Real-time Agent Monitoring:** Tracks agent status, health, and activity using simulated WebSocket data streams.
* **Responsive Layout:** Optimized view for desktop and tablet devices using **Tailwind CSS**.
* **Mock Data Generation:** Uses `@ngneat/falso` for realistic, configurable development data streams.
* **Build Process:** Optimized Docker multi-stage build for production-ready deployment on **NGINX**.

---

## 🚀 Tools & Technologies

| Tool/Technology | Description |
| :--- | :--- |
| **Vue 3** | Frontend framework (Composition API). |
| **TypeScript** | Robust type safety across the codebase. |
| **Vite** | Next-generation frontend tooling for fast development. |
| **Tailwind CSS** | Utility-first styling for responsiveness. |
| **Biome** | Fast linter and formatter for code quality. |
| **Vitest** | Unit and component testing framework. |
| **pnpm** | Efficient package management. |

---

## 🛠️ Getting Started

### 1. Prerequisites

Ensure you have the following installed:

* **Node.js** (v20+)
* **pnpm**
* **Docker**
* **Git**

### 2. Local Development

Clone the repository and run the development server:

**Clone the repository:**

```shell
git clone https://github.com/christianjtr/agent-orchestrator.git
```

**Run development server:**

```bash
pnpm install
pnpm dev
```

### 3. Running Locally via Docker

To run the built Docker image and access the dashboard:

1.  **Build the image** (if necessary):
    ```bash
    pnpm docker:build
    ```

2.  **Run the container** on port 8080:
    ```bash
    docker run -d -p 8080:80 agent-orchestrator-dashboard:latest
    ```

Access the dashboard in your browser at: **`http://localhost:8080`**

---

## 🔌 Mock WebSocket Configuration Environment Variables

These environment variables control the behavior of the **mock** WebSocket server functionality, typically used during development or testing to simulate real-time data flow without needing a live backend connection.

---

### Variable Breakdown

| Variable Name | Default Value (Example) | Description |
| :--- | :--- | :--- |
| **`VITE_WS_MOCK_INTERVAL_MS`** | `1000` | Defines the **main interval** (in milliseconds) between *periodic* simulated WebSocket messages. This is the standard delay for continuous data generation. |
| **`VITE_WS_MOCK_BURST_INTERVAL_MS`** | `20` | Defines the **delay** (in milliseconds) between individual messages *within a burst* sequence. This is used to simulate a sudden, rapid influx of data often seen right after a subscription or connection event. |
| **`VITE_WS_INITIAL_CONNECT_DELAY_MS`** | `100` | Defines the **initial delay** (in milliseconds) before the mock WebSocket reports a successful connection and starts sending data. This simulates network latency and the initial handshake time. |

---

### 📝 Usage Context

* These settings allow developers to fine-tune the **timing and density** of mock data traffic.
* For instance, setting `VITE_WS_MOCK_INTERVAL_MS` higher simulates **sparse** updates, while lowering `VITE_WS_MOCK_BURST_INTERVAL_MS` makes a data burst appear **more instantaneous**.

## 👀 Samples

##### Preview

<p align="center">
    <img src="https://github.com/christianjtr/agent-orchestrator/blob/main/samples/agent-orchestrator.gif" alt="gif-demo"/>
</p>



## 🗂️ Project Structure

This project follows a **feature-centric structure**, leveraging Vue's patterns for maximum clarity.

* `agent-orchestrator/`
    * `public/` (Static assets)
    * `src/`
        * `components/` (Reusable UI elements)
        * `composables/` (Reusable Vue logic/state, like hooks)
        * `generators/` (Logic for generating mock data, e.g., using falso)
        * `infrastructure/` (Core setup, environment configs, app initialization)
        * `layout/` (Main application shell and layout components)
        * `services/` (API clients, WebSocket connection handlers)
        * `styles/` (Global CSS variables and base styles)
        * `types/` (TypeScript interface and type definitions)
        * `App.vue` (Main application root component)
        * `main.ts` (Vue application entry point)
    * `.env.development` (Environment variables for local development)
    * `package.json` (Dependencies & scripts)
    * `vite.config.ts` (Vite config)

## 🧹 Code Quality

This project uses **Biome** and **Stylelint** to enforce code quality and consistent formatting.

| Command | Description |
| :--- | :--- |
| `pnpm format` | Formats all TypeScript/Vue files using Biome. |
| `pnpm format:css` | Formats CSS files using Prettier. |
| `pnpm lint` | Runs Biome linter on source code. |
| `pnpm lint:css` | Runs Stylelint on CSS files. |
| `pnpm check` | Runs Biome linter and automatically applies fixes. |
| `pnpm test` | Runs Vitest for testing purposes. |

## 👋 Contributing

We welcome contributions! Please follow these steps to contribute to the project:

1.  **Fork** the repository.
2.  Create a new feature branch (`git checkout -b feature/AmazingFeature`).
3.  Commit your changes (`git commit -m 'Add AmazingFeature'`).
4.  Ensure all tests pass (`pnpm test`) and run the formatter (`pnpm format`).
5.  Push to the branch (`git push origin feature/AmazingFeature`).
6.  Open a **Pull Request**.

## ✨ Implementation Details

This project was built with a focus on software engineering principles to ensure performance, maintainability, and architectural clarity.

> [!NOTE]  
> - ❗️The ovreall implementation can be enhanced off course.

---

### 1. Architectural Clarity & Reusability

| Criterion | Implementation Strategy |
| :--- | :--- |
| **Separation of Concerns** | The core data handling is fully isolated. **`src/services`** handles raw WebSocket connections and data ingestion/filtering. The Vue components only interact with the reactive data exposed by a Composables layer. |
| **Reusable Composables** | **`src/composables`** holds logic like `useAgentData`. This file encapsulates all reactive state management for agent data (status, telemetry) and exposes clean, ready-to-use variables, allowing any component to consume data without knowing the network layer. |

---

### 2. Performance & Reactivity

| Criterion | Implementation Strategy |
| :--- | :--- |
| **Reactivity** | **`computed`** properties are extensively used to derive complex state (e.g., filtering logs by text). This ensures that expensive recalculations only occur when the underlying raw data changes. |
| **Performance Decoupling** ***(🚧 Experimental)*** | The data ingestion rate is **decoupled** from the render rate. The WebSocket data stream is received at a high frequency, but the reactive state that drives the UI is **throttled** (e.g., updated every 100-200ms) within the Service layer, preventing UI lockup and avoiding unnecessary DOM updates during high-volume periods. |

---

### 3. Quality & Deployment

| Criterion | Implementation Strategy |
| :--- | :--- |
| **Type Safety** | Component props, composable function arguments, and service returns utilize strict TypeScript interfaces defined in **`src/types`**, guaranteeing robust type checking and improved code navigation. |
| **Docker Setup** | The `Dockerfile` uses a **multi-stage build**. Stage 1 (`node:20` build environment) compiles the Vue application. Stage 2 (lightweight **NGINX** base) serves only the resulting static production assets, resulting in a minimal, fast, and production-ready image. |

## 🚀 Scaling the Frontend Architecture to 5,000 Agents

#### Short Question: If this app had to handle 5,000 agents, what strictly technical changes would you make to the frontend architecture?

If the application had to handle **5,000 agents** receiving real-time telemetry updates, the primary focus would shift to reducing **DOM node count** and minimizing **Vue's reactivity overhead** from massive data ingestion.

> [!NOTE]  
> - ❗️We should monitor the performance at everytime of course, I would recommend the first option as a starting point.

#### 1. Rendering Optimizations (DOM) ⚙️

* **Virtual Scrolling:** Implement **Virtual Scrolling** or **Windowing** (using a library like `vue-virtual-scroller`). This is non-negotiable, as it ensures only the 20-50 rows visible in the viewport are rendered, drastically reducing DOM nodes and maintaining smooth scrolling performance.
* **Lazy Loading:** Ensure complex sub-components, charts, or detailed metrics are only rendered **conditionally**.

#### 2. Data Layer Optimizations 💾

* **Batch Processing & Throttling:** Replace simple throttling with a robust **batching system** in the service layer. Collect incoming WebSocket updates for a fixed period (e.g., 500ms).
* **Immutable Data Structures:** Utilize **immutable data structures** (or a library like Immer) for the main agent list. When an agent updates, create a new object and replace only that specific item in the array. This allows Vue's reactivity system to be highly efficient by only triggering updates for the components dependent on that single, changed item.

#### 3. State Management Refinement 🏦

* **Store Normalization:** Transition to a centralized store (**Pinia** or **Vuex**) and ensure the agent data is **normalized**. This makes updates over 5,000 items smoother by its reducing complexity.

## 📄 License

This project is licensed under the **MIT** License.
