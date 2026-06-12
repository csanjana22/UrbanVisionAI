const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PREDICT_SCRIPT = path.join(__dirname, '../../model/predict_image.py');

function getPythonPath() {
  if (process.env.PYTHON_PATH) return process.env.PYTHON_PATH;

  const windowsVenv = path.join(__dirname, '../../venv/Scripts/python.exe');
  if (fs.existsSync(windowsVenv)) return windowsVenv;

  const unixVenv = path.join(__dirname, '../../venv/bin/python');
  if (fs.existsSync(unixVenv)) return unixVenv;

  return process.platform === 'win32' ? 'python' : 'python3';
}

/**
 * Classify an urban issue from an image using the trained CNN (.h5) model.
 */
function classifyFromImage(imagePath) {
  return new Promise((resolve, reject) => {
    const python = getPythonPath();
    const proc = spawn(python, [PREDICT_SCRIPT, imagePath], {
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (chunk) => { stdout += chunk; });
    proc.stderr.on('data', (chunk) => { stderr += chunk; });

    proc.on('error', reject);

    proc.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(stderr.trim() || stdout.trim() || `CNN inference failed (exit ${code})`));
      }

      try {
        const result = JSON.parse(stdout.trim());
        if (result.error) return reject(new Error(result.error));
        resolve(result);
      } catch (error) {
        reject(new Error(`Failed to parse CNN output: ${stdout.trim() || error.message}`));
      }
    });
  });
}

module.exports = { classifyFromImage };
