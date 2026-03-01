import { Router } from 'express';
import { AllTemplates, getTemplatesByCategory, getTemplateById } from '../templates';
import { validateBody, ProcessTemplateSchema } from '../middleware/validation';

const router = Router();

/**
 * GET /api/templates - List all templates
 */
router.get('/', (_req, res) => {
  res.json(AllTemplates);
});

/**
 * GET /api/templates/:category - Get templates by category (skill|agent)
 */
router.get('/:category', (req, res) => {
  const { category } = req.params;

  if (category !== 'skill' && category !== 'agent') {
    res.status(400).json({
      error: 'Invalid category',
      message: 'Category must be "skill" or "agent"',
    });
    return;
  }

  const templates = getTemplatesByCategory(category);
  res.json(templates);
});

/**
 * GET /api/templates/id/:id - Get template by ID
 */
router.get('/id/:id', (req, res) => {
  const { id } = req.params;
  const template = getTemplateById(id);

  if (!template) {
    res.status(404).json({
      error: 'Template not found',
      message: `No template found with ID: ${id}`,
    });
    return;
  }

  res.json(template);
});

/**
 * POST /api/templates/process - Process template with variables
 */
router.post('/process', validateBody(ProcessTemplateSchema), (req, res) => {
  const { templateId, variables } = req.body;

  const template = getTemplateById(templateId);
  if (!template) {
    res.status(404).json({
      error: 'Template not found',
      message: `No template found with ID: ${templateId}`,
    });
    return;
  }

  try {
    // Simple template processing (replace {{variable}} with values)
    let processedContent = template.content;

    // Replace variables
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
      processedContent = processedContent.replace(regex, String(value));
    });

    // Handle conditionals {{#variable}}...{{/variable}}
    const conditionalRegex = /\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g;
    processedContent = processedContent.replace(conditionalRegex, (match, varName, content) => {
      return variables[varName] === true ? content : '';
    });

    res.json({
      success: true,
      template: {
        id: template.id,
        name: template.name,
        category: template.category,
      },
      content: processedContent,
      variables: variables,
    });
  } catch (error) {
    console.error('Error processing template:', error);
    res.status(500).json({
      error: 'Template processing failed',
      message: error instanceof Error ? error.message : String(error),
    });
  }
});

export default router;