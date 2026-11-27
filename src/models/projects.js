import db from './db.js';

const getAllProjects = async () => {
    const query = `
        SELECT project_id, organization_id, title, description, pr_location, pr_date
        FROM public.serviceProject;
    `;

    const result = await db.query(query);

    return result.rows;
};

const getProjectsByOrganizationId = async (organizationId) => {
    const query = `
        SELECT
          project_id,
          organization_id,
          title,
          description,
          pr_location,
          pr_date
        FROM public.serviceProject
        WHERE organization_id = $1
        ORDER BY pr_date;
    `;
    const queryParams = [organizationId];
    const result = await db.query(query, queryParams);

    return result.rows;
};

const getUpcomingProjects = async (number_of_projects) => {
    const query = `
        SELECT
          p.project_id,
          p.title,
          p.description,
          p.pr_date AS date,
          p.pr_location AS location,
          p.organization_id,
          o.name AS organization_name
        FROM public.serviceProject p
        JOIN public.organization o
          ON p.organization_id = o.organization_id
        WHERE p.pr_date >= CURRENT_DATE
        ORDER BY p.pr_date ASC
        LIMIT $1;
    `;
    const queryParams = [number_of_projects];
    const result = await db.query(query, queryParams);

    return result.rows;
};

const getProjectDetails = async (id) => {
    const query = `
        SELECT
          p.project_id,
          p.title,
          p.description,
          p.pr_date AS date,
          p.pr_location AS location,
          p.organization_id,
          o.name AS organization_name
        FROM public.serviceProject p
        JOIN public.organization o
          ON p.organization_id = o.organization_id
        WHERE p.project_id = $1;
    `;
    const queryParams = [id];
    const result = await db.query(query, queryParams);

    // Return the project, or null if no project has this ID
    return result.rows.length > 0 ? result.rows[0] : null;
};

const getProjectsByCategoryId = async (categoryId) => {
    const query = `
        SELECT
          p.project_id,
          p.title,
          p.description,
          p.pr_date AS date,
          p.pr_location AS location,
          p.organization_id,
          o.name AS organization_name
        FROM public.serviceProject p
        JOIN public.project_category pc
          ON p.project_id = pc.project_id
        JOIN public.organization o
          ON p.organization_id = o.organization_id
        WHERE pc.category_id = $1
        ORDER BY p.pr_date;
    `;
    const queryParams = [categoryId];
    const result = await db.query(query, queryParams);

    return result.rows;
};

/**
 * Creates a new service project in the database.
 * @param {string} title - The title of the project.
 * @param {string} description - A description of the project.
 * @param {string} location - Where the project takes place.
 * @param {string} date - The date of the project (YYYY-MM-DD).
 * @param {number} organizationId - The id of the organization running the project.
 * @returns {number} The id of the newly created project record.
 */
const createProject = async (title, description, location, date, organizationId) => {
    const query = `
      INSERT INTO serviceProject (title, description, pr_location, pr_date, organization_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING project_id
    `;

    const queryParams = [title, description, location, date, organizationId];
    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        throw new Error('Failed to create project');
    }

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Created new project with ID:', result.rows[0].project_id);
    }

    return result.rows[0].project_id;
};

/**
 * Updates an existing service project in the database.
 * @param {number} projectId - The id of the project to update.
 * @param {string} title - The new title of the project.
 * @param {string} description - The new description of the project.
 * @param {string} location - The new location of the project.
 * @param {string} date - The new date of the project (YYYY-MM-DD).
 * @param {number} organizationId - The id of the organization the project belongs to.
 * @returns {Object} The updated project record.
 */
const updateProject = async (projectId, title, description, location, date, organizationId) => {
    const query = `
      UPDATE serviceProject
      SET title = $1, description = $2, pr_location = $3, pr_date = $4, organization_id = $5
      WHERE project_id = $6
      RETURNING project_id, title, description, pr_location, pr_date, organization_id
    `;

    const queryParams = [title, description, location, date, organizationId, projectId];
    const result = await db.query(query, queryParams);

    if (result.rows.length === 0) {
        throw new Error('Project not found');
    }

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Updated project with ID:', projectId);
    }

    return result.rows[0];
};

// Export the model functions
export {
    getAllProjects,
    getProjectsByOrganizationId,
    getUpcomingProjects,
    getProjectDetails,
    getProjectsByCategoryId,
    createProject,
    updateProject
};