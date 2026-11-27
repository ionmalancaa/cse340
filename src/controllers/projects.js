// Import any needed model functions
import { getUpcomingProjects, getProjectDetails, createProject, updateProject } from '../models/projects.js';
import { getCategoriesByProjectId } from '../models/categories.js';
import { getAllOrganizations } from '../models/organizations.js';
import { body, validationResult } from 'express-validator';

// Define validation and sanitization rules for the project form.
// Max lengths for title and location match the VARCHAR(150) columns in the database.
const projectValidation = [
    body('title')
        .trim()
        .notEmpty()
        .withMessage('Project title is required')
        .bail()
        .isLength({ min: 3, max: 150 })
        .withMessage('Project title must be between 3 and 150 characters'),
    body('description')
        .trim()
        .notEmpty()
        .withMessage('Project description is required')
        .bail()
        .isLength({ max: 1000 })
        .withMessage('Project description cannot exceed 1000 characters'),
    body('location')
        .trim()
        .notEmpty()
        .withMessage('Project location is required')
        .bail()
        .isLength({ max: 150 })
        .withMessage('Project location cannot exceed 150 characters'),
    body('date')
        .trim()
        .notEmpty()
        .withMessage('Project date is required')
        .bail()
        .isISO8601({ strict: true })
        .withMessage('Please provide a valid date'),
    body('organizationId')
        .trim()
        .notEmpty()
        .withMessage('Please select an organization')
        .bail()
        .isInt({ min: 1 })
        .withMessage('Please select a valid organization')
];

// How many upcoming projects to show on the projects page
const NUMBER_OF_UPCOMING_PROJECTS = 5;

// Define any controller functions
const showProjectsPage = async (req, res) => {
    const projects = await getUpcomingProjects(NUMBER_OF_UPCOMING_PROJECTS);
    const title = 'Upcoming Service Projects';

    res.render('projects', { title, projects });
};

const showProjectDetailsPage = async (req, res, next) => {
    const projectId = req.params.id;
    const project = await getProjectDetails(projectId);

    // No project with this ID: send a 404 instead of crashing the template
    if (!project) {
        const err = new Error('Project Not Found');
        err.status = 404;
        return next(err);
    }

    const categories = await getCategoriesByProjectId(projectId);
    const title = project.title;

    res.render('project', { title, project, categories });
};

const showNewProjectForm = async (req, res) => {
    const organizations = await getAllOrganizations();
    const title = 'Add New Service Project';

    res.render('new-project', { title, organizations });
};

const processNewProjectForm = async (req, res) => {
    // Check for validation errors
    const results = validationResult(req);
    if (!results.isEmpty()) {
        // Validation failed - loop through errors
        results.array().forEach((error) => {
            req.flash('error', error.msg);
        });

        // Redirect back to the new project form
        return res.redirect('/new-project');
    }

    const { organizationId, title, description, location, date } = req.body;

    await createProject(title, description, location, date, organizationId);

    // Set a success flash message
    req.flash('success', 'Service project added successfully!');

    res.redirect('/projects');
};

/**
 * Formats a date as YYYY-MM-DD, the format a date input needs for its value.
 * Uses the local date parts so the day does not shift because of time zones.
 */
const formatDateForInput = (date) => {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const showEditProjectForm = async (req, res, next) => {
    const projectId = req.params.id;
    const projectDetails = await getProjectDetails(projectId);

    // No project with this ID: send a 404 instead of crashing the template
    if (!projectDetails) {
        const err = new Error('Project Not Found');
        err.status = 404;
        return next(err);
    }

    const organizations = await getAllOrganizations();
    const formattedDate = formatDateForInput(projectDetails.date);
    const title = 'Edit Service Project';

    res.render('edit-project', { title, projectDetails, organizations, formattedDate });
};

const processEditProjectForm = async (req, res) => {
    const projectId = req.params.id;

    // Check for validation errors
    const results = validationResult(req);
    if (!results.isEmpty()) {
        // Validation failed - loop through errors
        results.array().forEach((error) => {
            req.flash('error', error.msg);
        });

        // Redirect back to the edit form for this project
        return res.redirect(`/edit-project/${projectId}`);
    }

    const { organizationId, title, description, location, date } = req.body;

    await updateProject(projectId, title, description, location, date, organizationId);

    // Set a success flash message
    req.flash('success', 'Service project updated successfully!');

    res.redirect(`/project/${projectId}`);
};

// Export any controller functions
export {
    showProjectsPage,
    showProjectDetailsPage,
    showNewProjectForm,
    processNewProjectForm,
    showEditProjectForm,
    processEditProjectForm,
    projectValidation
};
