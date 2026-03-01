# Contributing to Claude Manager UI

First off, thank you for considering contributing to Claude Manager UI! It's people like you that make this tool better for everyone.

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Testing Guidelines](#testing-guidelines)
- [Pull Request Process](#pull-request-process)
- [Issue Reporting](#issue-reporting)

## Code of Conduct

This project and everyone participating in it is governed by our Code of Conduct. By participating, you are expected to uphold this code. Please report unacceptable behavior to the project maintainers.

## Development Setup

### Prerequisites

- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **Git**: v2.0.0 or higher

### Installation

1. **Fork and clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/claude-manager-ui.git
   cd claude-manager-ui
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Start development servers**
   ```bash
   npm run dev
   ```

   This will start:
   - Backend server at `http://localhost:5555`
   - Frontend dev server at `http://localhost:5173`

4. **Run tests**
   ```bash
   # Unit tests
   npm run test:unit

   # Integration tests
   npm run test:integration

   # E2E tests (requires running servers)
   npm run test:e2e
   ```

## Project Structure

```
claude-manager-ui/
├── client/               # React frontend
│   ├── src/
│   │   ├── components/   # Reusable UI components
│   │   ├── pages/        # Page components
│   │   ├── hooks/        # Custom React hooks
│   │   ├── utils/        # Utility functions
│   │   ├── store/        # Zustand state management
│   │   └── locales/      # i18n translation files
│   └── public/           # Static assets
│
├── server/               # Express backend
│   ├── src/
│   │   ├── routes/       # API route handlers
│   │   ├── middleware/   # Express middleware
│   │   ├── utils/        # Utility functions
│   │   ├── templates/    # Skill/Agent templates
│   │   └── services/     # Business logic services
│   └── dist/             # Compiled JavaScript
│
├── e2e/                  # End-to-end tests
├── docs/                 # Documentation
└── package.json          # Root package.json
```

## Development Workflow

### 1. Create a Branch

```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/your-bug-fix
```

### 2. Make Your Changes

- Write clean, documented code
- Follow the [coding standards](#coding-standards)
- Add tests for new functionality
- Update documentation as needed

### 3. Test Your Changes

```bash
# Run all tests
npm test

# Run specific test suite
npm run test:unit
npm run test:integration
npm run test:e2e

# Run tests in watch mode
npm run test:unit:watch
```

**Test Coverage Requirements:**
- Minimum **80% code coverage** for new code
- All tests must pass
- E2E tests for critical user flows

### 4. Commit Your Changes

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```bash
# Feature
git commit -m "feat: add template system for skills"

# Bug fix
git commit -m "fix: resolve path traversal vulnerability"

# Documentation
git commit -m "docs: update API documentation"

# Refactor
git commit -m "refactor: improve error handling"

# Test
git commit -m "test: add integration tests for sync endpoint"

# Chore
git commit -m "chore: update dependencies"
```

### 5. Push and Create PR

```bash
git push origin feature/your-feature-name
```

Then create a Pull Request on GitHub.

## Coding Standards

### TypeScript

- **Strict mode enabled** - No `any` types without justification
- **Explicit types** - Define types for all function parameters and returns
- **Interfaces over types** - Prefer interfaces for object shapes
- **Avoid type assertions** - Use type guards instead

### React

- **Functional components** - Use hooks, not class components
- **Component organization**:
  ```typescript
  // 1. Imports
  import { useState } from 'react'

  // 2. Types
  interface Props {
    title: string
  }

  // 3. Component
  export function MyComponent({ title }: Props) {
    // 4. Hooks
    const [state, setState] = useState('')

    // 5. Handlers
    const handleClick = () => {}

    // 6. Render
    return <div>{title}</div>
  }
  ```

- **Naming conventions**:
  - Components: PascalCase (`SkillCard`)
  - Hooks: camelCase with `use` prefix (`useApi`)
  - Utilities: camelCase (`formatDate`)

### Express

- **Async route handlers** - Always use try-catch or error middleware
- **Input validation** - Validate all request bodies with Zod
- **Error responses** - Use consistent error format:
  ```typescript
  {
    "error": "Error type",
    "message": "User-friendly message"
  }
  ```

### Security

- **Never trust user input** - Always validate and sanitize
- **Path validation** - Prevent directory traversal attacks
- **Rate limiting** - Apply appropriate rate limits
- **No secrets in code** - Use environment variables

### Code Quality

- **No console.log in production** - Use proper logging
- **No commented-out code** - Remove before committing
- **No unused imports** - Use ESLint to catch
- **Format with Prettier** - Run `npm run format`

## Testing Guidelines

### Unit Tests

- Test individual functions and components
- Use descriptive test names
- Follow AAA pattern: Arrange, Act, Assert

```typescript
describe('createSkill', () => {
  it('should create a skill with valid input', () => {
    // Arrange
    const input = { name: 'test-skill', content: 'Test content' }

    // Act
    const result = createSkill(input)

    // Assert
    expect(result.success).toBe(true)
  })

  it('should reject invalid skill names', () => {
    // Test error case
  })
})
```

### Integration Tests

- Test API endpoints
- Test database/file system interactions
- Mock external dependencies

### E2E Tests

- Test critical user flows
- Use Page Object Model pattern
- Test accessibility and keyboard navigation

## Pull Request Process

### Before Submitting

- [ ] Code compiles without errors
- [ ] All tests pass
- [ ] Test coverage ≥ 80%
- [ ] Code follows style guidelines
- [ ] Documentation updated
- [ ] Commit messages follow convention
- [ ] Branch is up to date with main

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
Describe testing done

## Checklist
- [ ] Tests added/updated
- [ ] Documentation updated
- [ ] Code follows standards
```

### Review Process

1. **Automated checks** - CI must pass
2. **Code review** - At least one approval required
3. **Testing** - Reviewers test the changes
4. **Merge** - Squash and merge to main

## Issue Reporting

### Bug Reports

Include:
- **Description** - Clear description of the bug
- **Steps to reproduce** - Detailed steps
- **Expected behavior** - What should happen
- **Actual behavior** - What actually happens
- **Screenshots** - If applicable
- **Environment** - OS, Node version, etc.

### Feature Requests

Include:
- **Use case** - Why is this needed?
- **Proposed solution** - How should it work?
- **Alternatives** - Other solutions considered

### Labels

- `bug` - Something isn't working
- `enhancement` - New feature or request
- `documentation` - Improvements to docs
- `good first issue` - Good for newcomers
- `help wanted` - Extra attention needed

## Getting Help

- **GitHub Discussions** - For questions and ideas
- **GitHub Issues** - For bugs and features
- **Code Review** - Ask for help in PRs

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing! 🎉