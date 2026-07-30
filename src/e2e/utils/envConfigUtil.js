const fs = require('fs');

const getEnvConfig = (env, path) => {
    try {
        logger.info(`reading env from path: ${path}`);
        const configFile = `${path}/${env}-config.json`;
        const configData = fs.readFileSync(configFile, "utf8");
        return JSON.parse(configData);
    } catch(error) {
        logger.error(`Error reading config file for ${env}:`, error);
        return {};
    }
}

module.exports = { getEnvConfig };