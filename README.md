# 🧳 TripShastra

> **AI-powered India trip planner** — tell it where you want to go, and it returns a complete trip plan: places to visit, hotels, flights, and cab routing — all from live APIs, orchestrated by intelligent agents.

---

## 1. Overview

TripShastra is a web-based agentic AI application for planning domestic India trips. A user fills in their travel details — destination, dates, budget, interests — and TripShastra's multi-agent backend autonomously queries four specialized external APIs in parallel, then assembles a personalized, day-wise trip plan.

The system is built around an **n8n multi-agent orchestration backend** where each agent handles one domain (places, hotels, flights, cabs), and a **React frontend** that renders the aggregated results as an interactive trip dashboard.

---

## 2. Features

### What the User Inputs

| Field | Description |
|---|---|
| **Origin City** | Departure city (e.g., Mumbai, Delhi) |
| **Destination** | Travel destination (e.g., Goa, Jaipur) |
| **Travel Dates** | Check-in and check-out dates |
| **No. of Travelers** | Number of adults |
| **Budget (per person)** | Approximate budget in INR |
| **Interests** | Multi-select: Beach, Culture, Food, Adventure, Wildlife, Heritage |
| **Hotel Preference** | Budget / 3-Star / 4-Star / Luxury |

![Upload WebApp UI 1](screenshots/WebApp%20-%20UI%201.png)

![Upload WebApp UI 1](screenshots/WebApp%20-%20UI%202.png)

### What the User Gets

- **📍 Place Recommendations** — Top sights and attractions ranked by season relevance and personal interests, sourced from Geoapify
- **🏨 Hotel Options** — Filtered by locality, budget, and star rating with price-per-night and a direct booking link
- **✈️ Flight Options** — Cheapest available flights for the travel dates, with airline, stops, duration, and fare
- **🚕 Cab Routing** — Day-wise inter-sightseeing cab routes with estimated fares, automatically grouped by geographic proximity
- **🗓 Day-wise Itinerary** — A structured day-by-day trip plan combining all of the above
- **💰 Trip Cost Summary** — Estimated total cost across flights, hotels, and local travel

![Upload WebApp UI 1](screenshots/WebApp%20-%20Places%20to%20visit.png)

![Upload WebApp UI 1](screenshots/WebApp%20-%20Flight%20Options.png)

![Upload WebApp UI 1](screenshots/WebApp%20-%20Hotel%20Optioins.png)

![Upload WebApp UI 1](screenshots/WebApp%20-%20Cabs%20n%20Places%20to%20visit.png)

---

## 3. Architecture

TripShastra uses a **multi-agent orchestration pattern** built on n8n. A master Orchestrator Agent receives the user's trip request and coordinates four specialized sub-agents, each responsible for a single domain. Their outputs are merged and formatted into a final trip plan.

```
┌────────────────────────────────────────────────────┐
│                   Web App (Frontend)               │
│         Trip Form  ──────►  Results Dashboard      │
└───────────────────────┬────────────────────────────┘
                        │ POST /webhook/trip-plan
                        ▼
┌────────────────────────────────────────────────────┐
│                  Webhook (API Gateway)             │
└───────────────────────┬────────────────────────────┘
                        │
                        ▼
┌────────────────────────────────────────────────────┐
│           Orchestration Agent (Master)             │
│  • Parses user intent with LLM                     │
│  • Extracts entities: destination, dates, budget   │
│  • Determines travel season context                │
│  • Dispatches sub-agents                           │
└──────┬──────────────┬──────────────┬───────────────┘
       │ (parallel)   │ (parallel)   │ (parallel)
       ▼              ▼              ▼
  ┌─────────┐   ┌─────────┐   ┌──────────┐
  │  Place  │   │  Hotel  │   │  Flight  │
  │  Agent  │   │  Agent  │   │  Agent   │
  └────┬────┘   └────┬────┘   └────┬─────┘
       │              │              │
  Geoapify       Booking.com     Amadeus API
  Places API     / Google Hotels  Flight Offers
       │
       │ (sequential — cab agent needs place list)
       ▼
  ┌─────────┐
  │   Cab   │
  │  Agent  │
  └────┬────┘
       │
  ONDC Mobility
       │
       └──────────────────────────────────────┐
                                              ▼
                              ┌───────────────────────────┐
                              │     Result Aggregator      │
                              │  Merges all 4 outputs →   │
                              │  LLM formats itinerary →  │
                              │  Returns JSON to frontend  │
                              └───────────────────────────┘
```

![Upload Architecture](screenshots/TripShastra%20-%20DLD.png)

### Orchestration Agent
The master n8n workflow that acts as the brain of TripShastra. It receives the trip request, uses an LLM (GPT-4o / Claude) to parse intent and extract structured entities, then dispatches sub-agents. Place, Hotel, and Flight agents run **in parallel**. The Cab Agent runs **sequentially after the Place Agent** returns, since it needs the confirmed place list to calculate routes. Once all agents complete, results are merged and an LLM formats the final itinerary.

### Sub-Agents

| Agent | Responsibility | External API |
|---|---|---|
| **Place Agent** | Recommends top attractions filtered by season and interests | Geoapify Places API |
| **Hotel Agent** | Finds hotels by locality, price range, and star rating | Booking.com (RapidAPI) |
| **Flight Agent** | Searches cheapest domestic flights for given dates | Amadeus Flight Offers Search |
| **Cab Agent** | Groups places into day-wise cab routes with fare estimates | ONDC Mobility |

Each sub-agent follows the same internal pattern:
```
Input → HTTP Request (External API) → LLM Filter/Rank → Return structured output
```

### Result Aggregator
After all four sub-agents return, an n8n Merge node combines their outputs. A final LLM step generates a day-wise itinerary with a cost summary. The complete trip plan JSON is returned to the frontend via the webhook response.

---

## 4. User Workflow

```
1. User opens TripShastra in browser
        │
        ▼
2. Fills Trip Planning Form
   (Origin, Destination, Dates, Budget, Interests, Hotel Preference)
        │
        ▼
3. Clicks "Plan My Trip"
   → Frontend sends POST request to n8n webhook
        │
        ▼
4. Loading screen shown (per-agent progress indicators)
        │
        ▼
5. n8n Orchestrator Agent parses the request
   → Dispatches Place, Hotel, Flight agents simultaneously
   → Dispatches Cab agent after Place agent returns
        │
        ▼
6. Each Sub-Agent queries its external API
   → LLM ranks and filters results
        │
        ▼
7. Result Aggregator merges all outputs
   → LLM generates a day-wise itinerary + cost summary
        │
        ▼
8. Frontend renders the Results Dashboard
   → Places tab, Hotels tab, Flights tab, Day-by-Day Itinerary
   → User reviews options and proceeds to book
```

---

## 5. Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React.js + Tailwind CSS (or Next.js) |
| **API Gateway** | Webhook (self-hosted or n8n Cloud) |
| **Orchestrator** | n8n Master Workflow + AI Agent node |
| **LLM** | OpenAI GPT-4o or Anthropic Claude |
| **Place Recommendations** | [Geoapify Places API](https://apidocs.geoapify.com/docs/places/) |
| **Hotel Search** | [Booking.com via RapidAPI](https://rapidapi.com/apidojo/api/booking) |
| **Flight Search** | [Amadeus Flight Offers Search](https://developers.amadeus.com/self-service/category/flights/api-doc/flight-offers-search) |
| **Cab Routing** | [ONDC Mobility Network](https://ondc.org/) |
| **Frontend Hosting** | Vercel |
| **Backend Hosting** | Docker + VPS (for self-hosted n8n) |

---

## 6. Setup

### Prerequisites

- Node.js 18+
- Docker (for self-hosted n8n)
- API keys for: Geoapify, RapidAPI (Booking.com), Amadeus, ONDC

---

## MVP Scope

This MVP covers **India domestic travel only**. Hotel and flight results link to external booking sites — 
We need to add more features and iterate further, it's still in MVP stage only and you could find many gaps. 
App will not accept any bookings and do not show any other details like Hotel, Flights and CABs.

---

## License

MIT
