# Smart Contract System for Cooperative Living and Shared Asset Management

A comprehensive blockchain-based system for managing cooperative communities and shared assets using Stacks smart contracts. This system enables transparent governance, automated financial management, and decentralized dispute resolution for housing cooperatives, co-working spaces, community gardens, and other shared-asset organizations.

## Overview

This project implements a decentralized autonomous system built on the Stacks blockchain (Bitcoin Layer 2) using Clarity smart contracts. It provides cooperative communities with tools for member management, asset tracking, democratic governance, financial accounting, and conflict resolution—all without requiring a central authority.

## Key Features

- **Member Management**: Register members, assign roles, track status, and manage membership lifecycle
- **Asset Registration & Tracking**: Register shared assets, track ownership, monitor usage, and manage maintenance schedules
- **Governance & Voting**: Create proposals, implement multiple voting mechanisms (simple majority, supermajority, quadratic voting), and automatically execute approved decisions
- **Financial Management**: Track contributions, record expenses, calculate distributions, and generate auditable financial reports
- **Dispute Resolution**: Submit disputes, assign resolvers, conduct resolution voting, and enforce outcomes with appeal mechanisms
- **Access Control**: Role-based permissions, function-level authorization, multi-signature requirements for critical operations
- **Asset Tokenization**: Support for fractional ownership through SIP-009 (NFT) and SIP-010 (FT) standards
- **Transparency & Auditability**: Immutable transaction records, complete voting history, and comprehensive audit trails

## Technology Stack

- **Blockchain**: Stacks (Bitcoin Layer 2)
- **Smart Contracts**: Clarity programming language
- **Testing Framework**: Clarinet SDK with Vitest
- **Runtime**: Node.js 18+
- **Package Manager**: npm
- **Development Tools**: Clarinet CLI
- **Bitcoin Integration**: sBTC for cross-chain asset transfers

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: Version 18.0.0 or higher ([download](https://nodejs.org/))
- **npm**: Version 9.0.0 or higher (included with Node.js)
- **Clarinet**: Version 2.0.0 or higher
  ```bash
  npm install -g @stacks/clarinet
  ```
- **Git**: For version control

Verify installations:
```bash
node --version
npm --version
clarinet --version
```

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/cooperative-smart-contracts.git
cd cooperative-smart-contracts
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Verify Clarinet Installation

```bash
clarinet --version
```

### 4. Initialize Local Development Environment

```bash
clarinet integrate
```

This command sets up the local Clarinet environment and prepares the project for development.

## Project Structure

```
cooperative-smart-contracts/
├── contracts/                    # Smart contract source files
│   ├── cooperative-core.clar    # Member management and core logic
│   ├── asset-registry.clar      # Asset tracking and tokenization
│   ├── financial-manager.clar   # Accounting and distributions
│   ├── governance-voting.clar   # Voting and proposal management
│   ├── dispute-resolver.clar    # Conflict resolution system
│   └── access-control.clar      # Permission and role management
├── tests/                        # Test files
│   ├── cooperative-core.test.ts
│   ├── asset-registry.test.ts
│   ├── financial-manager.test.ts
│   ├── governance-voting.test.ts
│   ├── dispute-resolver.test.ts
│   └── integration.test.ts
├── settings/                     # Network configuration
│   ├── Devnet.toml
│   ├── Testnet.toml
│   └── Mainnet.toml
├── Clarinet.toml                # Project configuration
├── package.json                 # Node.js dependencies
├── tsconfig.json                # TypeScript configuration
├── vitest.config.js             # Test runner configuration
├── PRD.md                        # Product Requirements Document
├── RESEARCH_FINDINGS.md          # Technical research and findings
├── IMPLEMENTATION_GUIDE.md       # Development implementation guide
├── RESEARCH_SUMMARY.md           # Executive research summary
└── README.md                     # This file
```

## Smart Contracts

### Core Contracts

| Contract | Purpose | Key Functions |
|----------|---------|---------------|
| `cooperative-core.clar` | Member management and core governance | `register-member`, `update-member-role`, `get-member-info` |
| `asset-registry.clar` | Asset tracking and ownership | `register-asset`, `transfer-asset`, `track-usage` |
| `financial-manager.clar` | Accounting and distributions | `record-contribution`, `record-expense`, `distribute-surplus` |
| `governance-voting.clar` | Proposal and voting system | `create-proposal`, `vote`, `execute-proposal` |
| `dispute-resolver.clar` | Conflict resolution | `submit-dispute`, `vote-resolution`, `enforce-outcome` |
| `access-control.clar` | Permission management | `grant-role`, `revoke-role`, `check-permission` |

### Contract Interactions

Contracts interact through well-defined interfaces:
- `cooperative-core` manages member state and coordinates other contracts
- `access-control` validates permissions for all operations
- `financial-manager` handles all fund transfers and accounting
- `governance-voting` manages proposal lifecycle
- `asset-registry` tracks shared resources
- `dispute-resolver` handles conflicts

## Testing

### Run All Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

This watches for changes in contracts and tests, automatically re-running tests when files change.

### Generate Test Coverage Report

```bash
npm run test:report
```

This generates a coverage report showing which contract functions are tested.

### Test Structure

Tests are written in TypeScript using Vitest and the Clarinet SDK:

```typescript
import { Clarinet, Tx, types } from '@hirosystems/clarinet-sdk';

Clarinet.test({
  name: "Member registration works correctly",
  async fn(chain, accounts) {
    const wallet1 = accounts.get('wallet_1')!;
    
    let block = chain.mineBlock([
      Tx.contractCall(
        'cooperative-core',
        'register-member',
        [types.principal(wallet1.address)],
        wallet1.address
      )
    ]);
    
    block.receipts[0].result.expectOk();
  }
});
```

## Deployment

### Testnet Deployment

Deploy to Stacks testnet for integration testing:

```bash
clarinet deployments generate --testnet
clarinet deployments apply --testnet
```

### Mainnet Deployment

Deploy to Stacks mainnet (after security audit):

```bash
clarinet deployments generate --mainnet
clarinet deployments apply --mainnet
```

### Deployment Checklist

- [ ] All tests passing
- [ ] Security audit completed
- [ ] Code review approved
- [ ] Documentation updated
- [ ] Testnet deployment successful
- [ ] Community feedback incorporated
- [ ] Emergency procedures documented

## Usage Examples

### Register a Member

```typescript
import { callContractFunction } from '@stacks/transactions';

const registerMember = async (memberAddress: string) => {
  const tx = await callContractFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: 'cooperative-core',
    functionName: 'register-member',
    functionArgs: [principalCV(memberAddress)],
    network: stacksNetwork,
    senderAddress: adminAddress
  });
  
  return tx;
};
```

### Create a Proposal

```typescript
const createProposal = async (title: string, description: string) => {
  const tx = await callContractFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: 'governance-voting',
    functionName: 'create-proposal',
    functionArgs: [
      stringAsciiCV(title),
      stringAsciiCV(description),
      uintCV(votingPeriodBlocks)
    ],
    network: stacksNetwork,
    senderAddress: memberAddress
  });
  
  return tx;
};
```

### Vote on a Proposal

```typescript
const voteOnProposal = async (proposalId: number, voteFor: boolean) => {
  const tx = await callContractFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: 'governance-voting',
    functionName: 'vote',
    functionArgs: [
      uintCV(proposalId),
      boolCV(voteFor)
    ],
    network: stacksNetwork,
    senderAddress: memberAddress
  });
  
  return tx;
};
```

## Documentation

Comprehensive documentation is available in the following files:

- **[PRD.md](./PRD.md)** - Complete Product Requirements Document with features, requirements, and success metrics
- **[RESEARCH_FINDINGS.md](./RESEARCH_FINDINGS.md)** - Technical research on Stacks, Clarity, governance models, and best practices
- **[IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)** - Step-by-step development guide with contract architecture and workflows
- **[RESEARCH_SUMMARY.md](./RESEARCH_SUMMARY.md)** - Executive summary of research findings and recommendations

Additional resources:
- [Stacks Documentation](https://docs.stacks.co)
- [Clarity Language Guide](https://clarity-lang.org)
- [Clarinet Documentation](https://docs.hiro.so/clarinet)

## Contributing

We welcome contributions from the community. To contribute:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes and add tests
4. Ensure all tests pass (`npm test`)
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

### Development Guidelines

- Write clear, descriptive commit messages
- Add tests for all new functionality
- Maintain test coverage above 90%
- Follow Clarity style guidelines
- Document complex logic with comments
- Update documentation for user-facing changes

## Security

### Security Audit

This project undergoes regular security audits by professional firms. Before mainnet deployment, all smart contracts are audited for:

- Access control vulnerabilities
- Integer overflow/underflow
- Reentrancy attacks
- Logic errors
- State consistency issues

### Responsible Disclosure

If you discover a security vulnerability, please email security@example.com instead of using the issue tracker. Include:

- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if available)

Please allow 90 days for the team to address the issue before public disclosure.

### Security Best Practices

- Never share private keys or seed phrases
- Verify contract addresses before interacting
- Use testnet for development and testing
- Review transaction details before signing
- Keep software and dependencies updated

## License

This project is licensed under the ISC License - see the LICENSE file for details.

## Support & Contact

For questions, issues, or suggestions:

- **GitHub Issues**: [Report bugs or request features](https://github.com/yourusername/cooperative-smart-contracts/issues)
- **Discussions**: [Join community discussions](https://github.com/yourusername/cooperative-smart-contracts/discussions)
- **Email**: contact@example.com
- **Discord**: [Join our community server](https://discord.gg/example)

## Roadmap

- **Phase 1** (Months 1-3): Core infrastructure and member management
- **Phase 2** (Months 4-6): Asset management and tokenization
- **Phase 3** (Months 7-9): Financial system and governance
- **Phase 4** (Months 10-12): Dispute resolution and mainnet launch

## Acknowledgments

This project builds on research into cooperative governance models, blockchain technology, and smart contract best practices. Special thanks to the Stacks community and Clarity language developers.

---

**Last Updated**: October 23, 2025  
**Version**: 1.0.0  
**Status**: Development

