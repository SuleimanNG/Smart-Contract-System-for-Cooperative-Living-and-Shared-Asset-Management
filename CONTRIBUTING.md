# Contributing to Smart Contract System for Cooperative Living

Thank you for your interest in contributing to this project! This document provides guidelines and instructions for contributing.

## Code of Conduct

We are committed to providing a welcoming and inclusive environment for all contributors. Please:

- Be respectful and constructive in all interactions
- Welcome diverse perspectives and experiences
- Focus on what is best for the community
- Show empathy towards other community members
- Report unacceptable behavior to the maintainers

## Getting Started

### 1. Fork and Clone

```bash
# Fork the repository on GitHub
# Clone your fork
git clone https://github.com/yourusername/cooperative-smart-contracts.git
cd cooperative-smart-contracts

# Add upstream remote
git remote add upstream https://github.com/original/cooperative-smart-contracts.git
```

### 2. Create a Branch

```bash
# Update main branch
git fetch upstream
git checkout main
git merge upstream/main

# Create feature branch
git checkout -b feature/your-feature-name
```

### 3. Set Up Development Environment

```bash
npm install
clarinet integrate
```

## Development Workflow

### Writing Smart Contracts

1. **Plan Your Changes**: Understand the contract architecture before making changes
2. **Follow Style Guidelines**: Use consistent naming and formatting
3. **Add Comments**: Document complex logic and assumptions
4. **Write Tests**: Create comprehensive tests for new functionality
5. **Test Locally**: Run all tests before committing

### Clarity Style Guide

```clarity
;; Use descriptive names
(define-private (is-member-authorized (member principal))
  (is-some (map-get? members member)))

;; Group related functions
(define-private (validate-amount (amount uint))
  (if (> amount u0)
    (ok true)
    (err ERR-INVALID-AMOUNT)))

;; Use constants for magic numbers
(define-constant MAX-MEMBERS u1000)
(define-constant VOTING-PERIOD u144)
```

### Writing Tests

```typescript
import { Clarinet, Tx, types } from '@hirosystems/clarinet-sdk';

Clarinet.test({
  name: "Descriptive test name",
  async fn(chain, accounts) {
    const wallet1 = accounts.get('wallet_1')!;
    
    // Arrange
    let setupBlock = chain.mineBlock([
      // Setup transactions
    ]);
    
    // Act
    let testBlock = chain.mineBlock([
      Tx.contractCall(
        'contract-name',
        'function-name',
        [types.uint(100)],
        wallet1.address
      )
    ]);
    
    // Assert
    testBlock.receipts[0].result.expectOk();
  }
});
```

### Test Coverage Requirements

- Minimum 90% code coverage
- All public functions must have tests
- Test both success and error cases
- Include edge cases and boundary conditions
- Test contract interactions

## Commit Guidelines

### Commit Message Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, missing semicolons, etc.)
- `refactor`: Code refactoring without feature changes
- `test`: Adding or updating tests
- `chore`: Build process, dependencies, etc.

### Examples

```
feat(governance): add quadratic voting support

Implement quadratic voting mechanism for proposals.
Voting power increases with square root of tokens.

Closes #123
```

```
fix(financial): correct distribution calculation

Fix rounding error in surplus distribution calculation
that caused small discrepancies in member payouts.

Fixes #456
```

## Pull Request Process

### Before Submitting

1. **Update Your Branch**
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Run Tests**
   ```bash
   npm test
   npm run test:report
   ```

3. **Check Code Quality**
   - Ensure consistent formatting
   - Remove debug code
   - Update documentation

### Submitting a PR

1. Push your branch to your fork
2. Open a Pull Request on GitHub
3. Fill out the PR template completely
4. Link related issues
5. Request review from maintainers

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Related Issues
Closes #(issue number)

## Testing
- [ ] Added tests
- [ ] All tests passing
- [ ] Coverage maintained above 90%

## Documentation
- [ ] Updated README
- [ ] Updated relevant docs
- [ ] Added code comments

## Checklist
- [ ] Code follows style guidelines
- [ ] No new warnings generated
- [ ] Tests added/updated
- [ ] Documentation updated
```

## Review Process

### What Reviewers Look For

- **Correctness**: Does the code work as intended?
- **Security**: Are there any security vulnerabilities?
- **Performance**: Are there performance implications?
- **Testing**: Is the code adequately tested?
- **Documentation**: Is the code well-documented?
- **Style**: Does it follow project guidelines?

### Responding to Feedback

- Address all comments
- Ask for clarification if needed
- Push updates to the same branch
- Mark conversations as resolved
- Request re-review when ready

## Types of Contributions

### Bug Reports

Include:
- Clear description of the bug
- Steps to reproduce
- Expected behavior
- Actual behavior
- Environment details (OS, Node version, etc.)
- Screenshots or error messages

### Feature Requests

Include:
- Clear description of the feature
- Use cases and benefits
- Proposed implementation (if applicable)
- Potential drawbacks or concerns

### Documentation

- Fix typos and unclear explanations
- Add examples and use cases
- Improve organization and structure
- Translate documentation

### Code Improvements

- Optimize performance
- Improve readability
- Reduce complexity
- Enhance security

## Development Tips

### Useful Commands

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:report

# Start Clarinet REPL
clarinet repl

# Check contract syntax
clarinet check

# Format code
clarinet format
```

### Debugging

```typescript
// Use console.log for debugging
console.log('Debug info:', value);

// Use Clarinet REPL for interactive testing
clarinet repl
> (contract-call? .cooperative-core register-member tx-sender)
```

### Common Issues

**Issue**: Tests fail with "contract not found"  
**Solution**: Run `clarinet integrate` to set up the environment

**Issue**: Type errors in tests  
**Solution**: Ensure TypeScript types are imported correctly

**Issue**: Contract deployment fails  
**Solution**: Check network configuration in settings/

## Documentation Standards

### Code Comments

```clarity
;; Public function to register a new member
;; Validates member address and checks authorization
;; Returns (ok true) on success or error code on failure
(define-public (register-member (member principal))
  (begin
    ;; Check if caller is authorized
    (asserts! (is-authorized tx-sender) (err ERR-UNAUTHORIZED))
    ;; Validate member address
    (asserts! (is-valid-principal member) (err ERR-INVALID-MEMBER))
    ;; Store member data
    (ok (map-set members member {role: "member", active: true}))
  )
)
```

### README Updates

- Update README.md for user-facing changes
- Add examples for new features
- Update architecture diagrams if needed
- Keep documentation in sync with code

## Release Process

Maintainers follow semantic versioning:

- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes

## Questions?

- Check existing issues and discussions
- Review documentation
- Ask in GitHub discussions
- Email maintainers

## Recognition

Contributors are recognized in:
- CONTRIBUTORS.md file
- Release notes
- Project documentation

Thank you for contributing to making cooperative living more accessible and transparent!

