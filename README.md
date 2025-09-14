# 🩺 Decentralized Medical Supply Chain

Welcome to a transparent and secure solution for tracking medical supplies on the Stacks blockchain! This project ensures the authenticity, traceability, and efficient distribution of medical supplies, combating counterfeit drugs and improving trust in the healthcare supply chain.

## ✨ Features

🔍 Track medical supplies from manufacturer to end-user  
✅ Verify authenticity of medical products using unique identifiers  
📦 Record batch details, including origin, expiry, and certifications  
🔐 Decentralized identity for stakeholders (manufacturers, distributors, pharmacies)  
🚨 Flag counterfeit or expired products  
📊 Audit supply chain transactions immutably  
🔄 Manage returns or recalls securely  

## 🛠 How It Works

**For Manufacturers**  
- Register as a manufacturer with a decentralized identity.  
- Create a batch of medical supplies with a unique batch ID, hash, and metadata (e.g., drug name, expiry date).  
- Call `register-batch` to record the batch on the blockchain.  

**For Distributors**  
- Verify batch authenticity using `verify-batch`.  
- Record transfer of batches to other distributors or pharmacies using `transfer-batch`.  
- Flag any suspicious batches with `flag-batch`.  

**For Pharmacies**  
- Check batch details and authenticity before dispensing using `get-batch-details`.  
- Record the sale or dispensing of supplies with `record-sale`.  

**For Regulators/Auditors**  
- Access immutable supply chain records using `audit-trail`.  
- Verify stakeholder identities and batch certifications.  

**For Patients**  
- Scan a batch ID to verify the authenticity and details of their medication using `verify-batch`.  

This system ensures transparency, reduces counterfeiting, and builds trust across the medical supply chain.

## 📜 Smart Contracts

The project uses 8 Clarity smart contracts to manage the supply chain process:

1. **IdentityManager**  
   - Manages decentralized identities for stakeholders (manufacturers, distributors, pharmacies).  
   - Functions: `register-identity`, `verify-identity`, `update-identity`.

2. **BatchRegistry**  
   - Registers medical supply batches with unique IDs and metadata.  
   - Functions: `register-batch`, `get-batch-details`.

3. **BatchVerification**  
   - Verifies the authenticity of batches using their hash and ID.  
   - Functions: `verify-batch`, `check-batch-status`.

4. **TransferManager**  
   - Tracks batch transfers between stakeholders.  
   - Functions: `transfer-batch`, `get-transfer-history`.

5. **FlagManager**  
   - Allows stakeholders to flag suspicious or counterfeit batches.  
   - Functions: `flag-batch`, `get-flagged-batches`.

6. **SaleRecorder**  
   - Records the final sale or dispensing of supplies to patients.  
   - Functions: `record-sale`, `get-sale-details`.

7. **AuditTrail**  
   - Provides an immutable audit trail for all supply chain actions.  
   - Functions: `audit-trail`, `get-action-log`.

8. **ReturnManager**  
   - Manages returns or recalls of defective or expired batches.  
   - Functions: `initiate-return`, `process-return`.

## 🚀 Getting Started

### Prerequisites
- Stacks blockchain environment (testnet or mainnet).  
- Clarity development tools (e.g., Clarinet).  
- A wallet compatible with Stacks (e.g., Hiro Wallet).  

### Installation
1. Clone this repository:  
   ```bash
   git clone https://github.com/your-repo/decentralized-medical-supply-chain.git
   ```
2. Navigate to the project directory:  
   ```bash
   cd decentralized-medical-supply-chain
   ```
3. Install dependencies and deploy contracts using Clarinet:  
   ```bash
   clarinet integrate
   ```

### Usage
1. **Register as a Stakeholder**: Use `IdentityManager` to register your decentralized identity.  
2. **Create a Batch**: Manufacturers call `register-batch` in `BatchRegistry` with batch details.  
3. **Transfer Batches**: Distributors use `TransferManager` to record batch transfers.  
4. **Verify Authenticity**: Pharmacies and patients use `BatchVerification` to confirm batch legitimacy.  
5. **Audit the Chain**: Regulators use `AuditTrail` to review all transactions.  

## 🛡️ Security
- Decentralized identities ensure stakeholder privacy.  
- Immutable records prevent tampering.  
- Batch verification prevents counterfeit drugs from entering the supply chain.  
