#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * Component Templates for MAIS+ Prompt Enhancer
 *
 * Generates content for each MAIS-PROMPTS component.
 * Framework: M-A-I-S | P-R-O-M | P-T-S
 *
 * @module component-templates
 */

/**
 * @owner mais_tech_one
 * MAIS-PROMPTS Component Definitions
 */
const COMPONENT_DEFINITIONS = {
  // PRIMARY ROW
  M1: {
    key: 'M1',
    code: 'Mission',
    fullName: 'Mission',
    description: 'Clear objective aligned with project goals',
    required: true,
    order: 1
  },
  A: {
    key: 'A',
    code: 'Architecture',
    fullName: 'Architecture',
    description: 'Technical context, stack, constraints',
    required: true,
    order: 2
  },
  I: {
    key: 'I',
    code: 'Instructions',
    fullName: 'Instructions',
    description: 'Explicit step-by-step requirements',
    required: false,
    order: 3
  },
  S1: {
    key: 'S1',
    code: 'Standards',
    fullName: 'Standards',
    description: 'Code quality, style, patterns to follow',
    required: false,
    order: 4
  },

  // SECONDARY ROW
  P1: {
    key: 'P1',
    code: 'Persona',
    fullName: 'Persona',
    description: 'Role/expertise level required',
    required: false,
    order: 5
  },
  R: {
    key: 'R',
    code: 'Requirements',
    fullName: 'Requirements',
    description: 'Functional and non-functional specs',
    required: false,
    order: 6
  },
  O: {
    key: 'O',
    code: 'Output',
    fullName: 'Output',
    description: 'Expected deliverable format',
    required: true,
    order: 7
  },
  M2: {
    key: 'M2',
    code: 'Metrics',
    fullName: 'Metrics',
    description: 'Success criteria and validation',
    required: false,
    order: 8
  },

  // TOT ROW (Tree-of-Thought)
  P2: {
    key: 'P2',
    code: 'Paths',
    fullName: 'Paths (ToT)',
    description: 'Multiple reasoning paths, alternatives',
    required: false,
    order: 9
  },
  T: {
    key: 'T',
    code: 'Tests',
    fullName: 'Tests',
    description: 'Test requirements and acceptance criteria',
    required: false,
    order: 10
  },
  S2: {
    key: 'S2',
    code: 'Selection',
    fullName: 'Selection',
    description: 'Criteria for choosing best path',
    required: false,
    order: 11
  }
};

/**
 * @owner mais_tech_one
 * Default persona options
 */
const PERSONAS = {
  senior_dev: {
    name: 'Senior Developer',
    expertise: 'Full-stack development, best practices, clean code',
    level: 'senior'
  },
  architect: {
    name: 'Software Architect',
    expertise: 'System design, scalability, patterns',
    level: 'principal'
  },
  security_expert: {
    name: 'Security Expert',
    expertise: 'OWASP, authentication, encryption, compliance',
    level: 'senior'
  },
  devops: {
    name: 'DevOps Engineer',
    expertise: 'CI/CD, containers, infrastructure, monitoring',
    level: 'senior'
  },
  qa_engineer: {
    name: 'QA Engineer',
    expertise: 'Testing strategies, automation, quality gates',
    level: 'senior'
  }
};

/**
 * @owner mais_tech_one
 * ComponentTemplates class
 */
class ComponentTemplates {
  constructor(context = {}) {
    this.context = {
      stack: context.stack || 'Node.js/TypeScript',
      framework: context.framework || 'React',
      testingFramework: context.testingFramework || 'Jest',
      styleGuide: context.styleGuide || 'MAIS+ Clean Code Standards',
      projectRoot: context.projectRoot || '.',
      ...context
    };
  }

  /**
   * Generate content for a component
   * @param {Object} component - Component definition
   * @param {Object} options - Generation options
   * @returns {string} Generated content
   */
  generate(component, options) {
    const { original, analysis, mode, taskType, paths } = options;
    const generator = this.getGenerator(component.key);

    if (!generator) {
      return this.generateGeneric(component, original);
    }

    return generator.call(this, {
      original,
      analysis,
      mode,
      taskType,
      paths,
      context: this.context
    });
  }

  /**
   * Get generator function for a component
   */
  getGenerator(componentKey) {
    const generators = {
      M1: this.generateMission,
      A: this.generateArchitecture,
      I: this.generateInstructions,
      S1: this.generateStandards,
      P1: this.generatePersona,
      R: this.generateRequirements,
      O: this.generateOutput,
      M2: this.generateMetrics,
      P2: this.generatePaths,
      T: this.generateTests,
      S2: this.generateSelection
    };

    return generators[componentKey];
  }

  /**
   * Generate Mission component
   */
  generateMission(options) {
    const { original, analysis } = options;

    // Extract mission from original prompt
    const mission = this.extractMission(original);

    return `**Objective:** ${mission}

**Context:** This task requires ${analysis.hasCodeContext ? 'code implementation' : 'analysis and planning'}.
${analysis.hasConstraints ? '**Constraints Detected:** Must adhere to specified requirements.' : ''}`;
  }

  /**
   * Extract mission from prompt
   */
  extractMission(prompt) {
    // Remove common prefixes
    let mission = prompt
      .replace(/^(please |can you |i need |i want |help me |necesito |quiero |ayudame a )/gi, '')
      .replace(/^(to )/gi, '');

    // Capitalize first letter
    mission = mission.charAt(0).toUpperCase() + mission.slice(1);

    // Ensure it ends with a period
    if (!mission.endsWith('.') && !mission.endsWith('?') && !mission.endsWith('!')) {
      mission += '.';
    }

    return mission;
  }

  /**
   * Generate Architecture component
   */
  generateArchitecture(options) {
    const { context } = options;

    return `**Stack:** ${context.stack}
**Framework:** ${context.framework}
**Project Structure:** Standard MAIS+ project layout

**Technical Constraints:**
- Follow existing patterns in the codebase
- Maintain backward compatibility
- Consider performance implications
- Ensure type safety (TypeScript)`;
  }

  /**
   * Generate Instructions component
   */
  generateInstructions(options) {
    const { original, taskType } = options;

    const instructionTemplates = {
      code_generation: this.getCodeGenerationInstructions(original),
      debugging: this.getDebuggingInstructions(original),
      refactoring: this.getRefactoringInstructions(original),
      testing: this.getTestingInstructions(original),
      documentation: this.getDocumentationInstructions(original),
      default: this.getDefaultInstructions(original)
    };

    return instructionTemplates[taskType] || instructionTemplates.default;
  }

  /**
   * Get code generation instructions
   */
  getCodeGenerationInstructions(prompt) {
    return `**Step-by-Step Approach:**
1. Analyze requirements and existing codebase patterns
2. Design the solution structure before coding
3. Implement core functionality first
4. Add error handling and edge cases
5. Write/update tests
6. Document changes

**Implementation Notes:**
- Use existing utilities and patterns from the project
- Follow the established file/folder structure
- Ensure proper TypeScript types are defined`;
  }

  /**
   * Get debugging instructions
   */
  getDebuggingInstructions(prompt) {
    return `**Debugging Process:**
1. Reproduce and isolate the issue
2. Identify root cause through analysis
3. Implement minimal fix
4. Add regression test
5. Verify no side effects

**Diagnostic Questions:**
- When does the error occur?
- What changed recently?
- What are the exact error messages?`;
  }

  /**
   * Get refactoring instructions
   */
  getRefactoringInstructions(prompt) {
    return `**Refactoring Approach:**
1. Identify code smells and improvement areas
2. Ensure existing tests pass
3. Apply one refactoring at a time
4. Run tests after each change
5. Update documentation if needed

**Principles:**
- Preserve existing behavior
- Improve readability and maintainability
- Reduce complexity where possible`;
  }

  /**
   * Get testing instructions
   */
  getTestingInstructions(prompt) {
    return `**Testing Strategy:**
1. Identify test scenarios (happy path + edge cases)
2. Write failing tests first (if applicable)
3. Implement test code
4. Ensure tests are isolated and deterministic
5. Verify coverage

**Test Types to Consider:**
- Unit tests for individual functions
- Integration tests for component interactions
- Edge case and error handling tests`;
  }

  /**
   * Get documentation instructions
   */
  getDocumentationInstructions(prompt) {
    return `**Documentation Approach:**
1. Identify target audience
2. Structure content logically
3. Include practical examples
4. Add code snippets where helpful
5. Link to related resources

**Format:**
- Clear headings and sections
- Code examples in fenced blocks
- Links to relevant files/functions`;
  }

  /**
   * Get default instructions
   */
  getDefaultInstructions(prompt) {
    return `**Approach:**
1. Analyze the request thoroughly
2. Plan the solution
3. Execute with quality in mind
4. Verify results
5. Document changes if significant`;
  }

  /**
   * Generate Standards component
   */
  generateStandards(options) {
    const { context } = options;

    return `**Code Quality:**
- Clean Code principles (uncle bob)
- SOLID design principles
- DRY (Don't Repeat Yourself)
- KISS (Keep It Simple, Stupid)

**Style Guide:** ${context.styleGuide}

**Best Practices:**
- Meaningful variable and function names
- Functions should do one thing well
- Avoid magic numbers/strings
- Handle errors gracefully
- Write self-documenting code`;
  }

  /**
   * Generate Persona component
   */
  generatePersona(options) {
    const { taskType } = options;

    const personaMap = {
      architecture_decision: PERSONAS.architect,
      debugging: PERSONAS.senior_dev,
      security_related: PERSONAS.security_expert,
      testing: PERSONAS.qa_engineer,
      default: PERSONAS.senior_dev
    };

    const persona = personaMap[taskType] || personaMap.default;

    return `**Role:** ${persona.name}
**Expertise:** ${persona.expertise}
**Level:** ${persona.level}

Act as a ${persona.name} with deep expertise in ${persona.expertise}. Provide guidance that reflects industry best practices and production-ready solutions.`;
  }

  /**
   * Generate Requirements component
   */
  generateRequirements(options) {
    const { analysis } = options;

    const requirements = [];

    if (analysis.hasConstraints) {
      requirements.push('- Must meet all specified constraints');
    }

    requirements.push('- Solution must be production-ready');
    requirements.push('- Code must be maintainable and readable');
    requirements.push('- No security vulnerabilities');
    requirements.push('- Proper error handling');

    return `**Functional Requirements:**
- Complete the requested functionality

**Non-Functional Requirements:**
${requirements.join('\n')}

**Acceptance Criteria:**
- Solution works as expected
- Tests pass
- Code review approved`;
  }

  /**
   * Generate Output component
   */
  generateOutput(options) {
    const { taskType } = options;

    const outputFormats = {
      code_generation: `**Expected Deliverables:**
- Complete implementation code
- Type definitions (if TypeScript)
- Test files
- Brief explanation of approach

**Format:**
- Code in fenced blocks with language tag
- Clear comments for complex logic
- File paths for context`,
      debugging: `**Expected Deliverables:**
- Root cause analysis
- Fix implementation
- Regression test
- Summary of changes

**Format:**
- Clear explanation of the issue
- Step-by-step fix description
- Code changes highlighted`,
      documentation: `**Expected Deliverables:**
- Well-structured documentation
- Code examples where appropriate
- Links to related resources

**Format:**
- Markdown format
- Clear section headings
- Practical examples`,
      default: `**Expected Deliverables:**
- Complete solution
- Explanation of approach
- Any relevant artifacts

**Format:**
- Structured and organized
- Easy to understand and follow`
    };

    return outputFormats[taskType] || outputFormats.default;
  }

  /**
   * Generate Metrics component
   */
  generateMetrics(options) {
    return `**Success Criteria:**
- [ ] Task completed as specified
- [ ] No regressions introduced
- [ ] Tests pass (if applicable)
- [ ] Code quality standards met
- [ ] Documentation updated (if needed)

**Quality Gates:**
- Code review approval
- Test coverage maintained
- No new lint errors`;
  }

  /**
   * Generate Paths component (ToT mode)
   */
  generatePaths(options) {
    const { paths, mode } = options;

    if (mode !== 'tot' || !paths || paths.length === 0) {
      return '';
    }

    let content = '**Exploring multiple approaches to find the optimal solution:**\n\n';

    paths.forEach((path, index) => {
      const letter = String.fromCharCode(65 + index); // A, B, C...
      content += `### Path ${letter}: ${path.approach}\n`;
      if (path.placeholder) {
        content += '*To be explored during analysis*\n';
      } else {
        if (path.pros && path.pros.length > 0) {
          content += `**Pros:** ${path.pros.join(', ')}\n`;
        }
        if (path.cons && path.cons.length > 0) {
          content += `**Cons:** ${path.cons.join(', ')}\n`;
        }
      }
      content += '\n';
    });

    content += '**Analysis:** Evaluate each path against project requirements and constraints.';

    return content;
  }

  /**
   * Generate Tests component
   */
  generateTests(options) {
    const { context } = options;

    return `**Testing Requirements:**
- Unit tests for new/modified functions
- Integration tests if multiple components affected
- Edge case coverage
- Error scenario tests

**Framework:** ${context.testingFramework}

**Test Structure:**
- Arrange-Act-Assert pattern
- Descriptive test names
- Isolated test cases`;
  }

  /**
   * Generate Selection component (ToT mode)
   */
  generateSelection(options) {
    const { paths, mode } = options;

    if (mode !== 'tot') {
      return '';
    }

    return `**Selection Criteria:**
1. Alignment with project requirements
2. Maintainability and readability
3. Performance implications
4. Time to implement
5. Risk assessment

**Recommendation Process:**
- Evaluate each path against criteria
- Score and compare options
- Select optimal approach with justification
- Document reasoning for future reference

**Confidence Threshold:** Provide recommendation with confidence level (High/Medium/Low)`;
  }

  /**
   * Generate generic fallback content
   */
  generateGeneric(component, original) {
    return `**${component.fullName}:** ${component.description}

_Derived from request: ${original.substring(0, 100)}..._`;
  }

  /**
   * Update context
   */
  updateContext(newContext) {
    this.context = { ...this.context, ...newContext };
  }
}

module.exports = ComponentTemplates;

// Export for external use
module.exports.COMPONENT_DEFINITIONS = COMPONENT_DEFINITIONS;
module.exports.PERSONAS = PERSONAS;
