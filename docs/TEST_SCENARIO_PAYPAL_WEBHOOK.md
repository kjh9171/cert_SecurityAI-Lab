# 🧪 PayPal Webhook Integration - Test Scenario

**Target**: Verify that a successful PayPal payment triggers order completion and immediate user access (Subscription activation) without data corruption.

## 🛠️ Prerequisites
- Database: NeonDB (PostgreSQL) with Prisma schema applied.
- Environment: `PAYPAL_CLIENT_ID` and `PAYPAL_SECRET` configured.
- Test Tool: Postman or `curl`.

---

## 📋 Scenario 1: Successful Payment Flow (Happy Path)
**Objective**: Ensure `Order` status changes to `COMPLETED` and `Subscription` becomes `ACTIVE`.

| Step | Action | Expected Result |
| :--- | :--- | :--- |
| 1 | Create an `Order` in DB with `status: PENDING` and a specific `paypalOrderId`. | Order exists in DB. |
| 2 | Send `POST /api/webhooks/paypal` with payload `event_type: "PAYMENT.CAPTURE.COMPLETED"` and matching `paypalOrderId`. | API returns `200 OK`. |
| 3 | Check `Order` table for the specific ID. | `status` is now `COMPMTED`. |
| 4 | Check `Subscription` table for the associated `userId`. | `status` is `ACTIVE`, `currentPeriodEnd` is in future. |

## 📋 Scenario 2: Idempotency & Duplicate Webhook (Safety Test)
**Objective**: Ensure that receiving the same webhook twice does not create duplicate subscriptions or crash the system.

| Step | Action | Expected Result |
| :--- | :--- | :--- |
| 1 | Repeat the successful payload from Scenario 1 immediately. | API returns `200 OK`. |
| 2 | Check `Order` status in DB. | Remains `COMPLETED` (No error). |
| 3 | Check `Subscription` count for this user. | Exactly **one** subscription record exists. |

## 📋 Scenario 3: Invalid Signature (Security Test)
**Objective**: Ensure unauthorized payloads are rejected.

| Step | Action | Expected Result |
| :--- | :--- | :--- |
| 1 | Send a payload with a modified/malicious body but fake headers. | API returns `401 Unauthorized`. |
| 2 | Check DB state. | No changes made to Order or Subscription. |

## 📋 Scenario 4: Missing Order ID (Edge Case)
**Objective**: Handle cases where the webhook arrives for an order not found in our system.

| Step | Action | Expected Result |
| :--- | :--- | :--- |
| 1 | Send `PAYMENT.CAPTURE.COMPLETED` with a random, non-existent `paypalOrderId`. | API returns `500 Internal Server Error` (or handled error). |
| 2 | Check logs. | Log shows: `Order not found for PayPal ID...` |

---
**Status**: 🟢 Ready for QA