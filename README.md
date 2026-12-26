# VendorPlus — Supply Chain & Flow Analysis

A focused extraction of the **Supply Chain & Flow Analysis** feature I led in VendorPlus, a team project for CS411 (Database Systems) at the University of Illinois Urbana-Champaign.

VendorPlus is a market-intelligence platform built on public [USAspending.gov](https://www.usaspending.gov/) data that helps go-to-market teams find and win government contracts. This repo contains the application code for the feature I designed and built: visualizing how money flows through the federal contract network and how contracts relate across tiers.

## What it does

Given a NAICS industry code and a date range, the feature maps the award network in three tiers — federal department → prime contractor → subcontractor — showing money flow and contract relationships, with filters and summary charts.

- Radial network graph (D3) with department / prime / subcontractor rings
- Money-flow chart, market-share donut, efficiency histogram
- Nuxt server endpoint that validates input and calls the `VendorNetwork` stored procedure

## My role

I led this feature end to end: relational mapping design for contract connections, the stored-procedure interface and its data-retrieval optimization, isolation-level settings for secure concurrent access, and full frontend integration (Nuxt 3 / Vue 3, TypeScript, D3).

## Notes

- The `VendorNetwork` stored procedure lives in the team's database and was not committed to the course repository; this repo contains the application code that calls it.
- This repo is an individual extraction from the team repository (`su26-cs411-team011-BeToGe`, CS411 team 011) for portfolio review; teammates' code is intentionally not included.

## Tech

Nuxt 3 · Vue 3 · TypeScript · D3 · Node.js (H3 server route) · stored procedures