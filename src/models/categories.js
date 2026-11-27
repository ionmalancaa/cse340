import db from './db.js';

const getAllCategories = async () => {
    const query = `
        SELECT category_id, name
        FROM public.category
        ORDER BY name;
    `;

    const result = await db.query(query);

    return result.rows;
};

const getCategoryDetails = async (categoryId) => {
    const query = `
        SELECT category_id, name
        FROM public.category
        WHERE category_id = $1;
    `;
    const queryParams = [categoryId];
    const result = await db.query(query, queryParams);

    // Return the category, or null if no category has this ID
    return result.rows.length > 0 ? result.rows[0] : null;
};

const getCategoriesByProjectId = async (projectId) => {
    const query = `
        SELECT
          c.category_id,
          c.name
        FROM public.category c
        JOIN public.project_category pc
          ON c.category_id = pc.category_id
        WHERE pc.project_id = $1
        ORDER BY c.name;
    `;
    const queryParams = [projectId];
    const result = await db.query(query, queryParams);

    return result.rows;
};

/**
 * Assigns a single category to a project in the project_category table.
 * Only used inside this file by updateCategoryAssignments.
 * @param {number} projectId - The id of the project.
 * @param {number} categoryId - The id of the category to assign.
 */
const assignCategoryToProject = async (projectId, categoryId) => {
    const query = `
        INSERT INTO project_category (project_id, category_id)
        VALUES ($1, $2);
    `;
    const queryParams = [projectId, categoryId];
    await db.query(query, queryParams);
};

/**
 * Replaces all category assignments for a project with a new set.
 * @param {number} projectId - The id of the project.
 * @param {number[]} categoryIds - The ids of the categories the project should have.
 */
const updateCategoryAssignments = async (projectId, categoryIds) => {
    // Remove all of the project's current category assignments
    const deleteQuery = `
        DELETE FROM project_category
        WHERE project_id = $1;
    `;
    await db.query(deleteQuery, [projectId]);

    // Add each of the selected categories
    for (const categoryId of categoryIds) {
        await assignCategoryToProject(projectId, categoryId);
    }
};

// PostgreSQL error code for a UNIQUE constraint violation
const UNIQUE_VIOLATION = '23505';

/**
 * Turns a duplicate-name database error into an error the controller can recognize
 * without knowing anything about the database.
 */
const handleDuplicateName = (error) => {
    if (error.code === UNIQUE_VIOLATION) {
        const duplicateError = new Error('A category with that name already exists');
        duplicateError.isDuplicate = true;
        throw duplicateError;
    }
    throw error;
};

/**
 * Creates a new category in the database.
 * @param {string} name - The name of the category.
 * @returns {number} The id of the newly created category record.
 */
const createCategory = async (name) => {
    const query = `
        INSERT INTO category (name)
        VALUES ($1)
        RETURNING category_id;
    `;
    const queryParams = [name];

    let result;
    try {
        result = await db.query(query, queryParams);
    } catch (error) {
        handleDuplicateName(error);
    }

    if (result.rows.length === 0) {
        throw new Error('Failed to create category');
    }

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Created new category with ID:', result.rows[0].category_id);
    }

    return result.rows[0].category_id;
};

/**
 * Updates the name of an existing category in the database.
 * @param {number} categoryId - The id of the category to update.
 * @param {string} name - The new name of the category.
 * @returns {Object} The updated category record.
 */
const updateCategory = async (categoryId, name) => {
    const query = `
        UPDATE category
        SET name = $1
        WHERE category_id = $2
        RETURNING category_id, name;
    `;
    const queryParams = [name, categoryId];

    let result;
    try {
        result = await db.query(query, queryParams);
    } catch (error) {
        handleDuplicateName(error);
    }

    if (result.rows.length === 0) {
        throw new Error('Category not found');
    }

    if (process.env.ENABLE_SQL_LOGGING === 'true') {
        console.log('Updated category with ID:', categoryId);
    }

    return result.rows[0];
};

// Export the model functions
export {
    getAllCategories,
    getCategoryDetails,
    getCategoriesByProjectId,
    updateCategoryAssignments,
    createCategory,
    updateCategory
};
