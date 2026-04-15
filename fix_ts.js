const fs = require('fs');
const path = require('path');

const filesToFix = [
  'backend/routes/tasksRoutes.js',
  'frontend/src/pages/dashboard/TasksPage.tsx',
  'frontend/src/pages/admin/AssignTasks.tsx',
  'frontend/src/pages/admin/UsersManagement.tsx'
];

const dir = __dirname;

filesToFix.forEach(file => {
  const filePath = path.join(dir, file);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');

    // Fix backslashes before backticks and vars
    content = content.replace(/\\\`/g, '\`');
    content = content.replace(/\\\$/g, '$');

    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Fixed:', file);
  } else {
    console.log('Not found:', file);
  }
});
