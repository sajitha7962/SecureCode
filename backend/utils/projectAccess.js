const { ROLES } = require('./constants');

const getOwnerIdString = (project) => {
    if (!project || !project.owner_id) return '';
    return project.owner_id._id ? project.owner_id._id.toString() : project.owner_id.toString();
};

const isAssignedAnalyst = (project, userId) => {
    if (!project || !Array.isArray(project.assigned_analysts)) return false;
    return project.assigned_analysts.some((analyst) => {
        const id = analyst._id ? analyst._id.toString() : analyst.toString();
        return id === userId;
    });
};

const canAccessProject = (project, user) => {
    if (!project || !user) return false;
    if (user.role === ROLES.ADMIN) return true;
    if (getOwnerIdString(project) === user.id) return true;
    if (user.role === ROLES.ANALYST && isAssignedAnalyst(project, user.id)) return true;
    return false;
};

const canModifyProject = (project, user) => {
    if (!project || !user) return false;
    if (user.role === ROLES.ADMIN) return true;
    return getOwnerIdString(project) === user.id;
};

module.exports = {
    canAccessProject,
    canModifyProject
};
