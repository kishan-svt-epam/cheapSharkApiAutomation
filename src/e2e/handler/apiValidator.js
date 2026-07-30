const { expect } = require('@playwright/test');
const Ajv = require('ajv');
const addFormats = require("ajv-formats");

exports.ApiValidator = class ApiValidator {
    async validateResponseStatus(response, expectedStatusCode) {
        expect(response.status()).toBe(expectedStatusCode);
    }

    async validateEmptyArray(response) {
        const array = await response.json();
        expect(Array.isArray(array)).toBeTruthy();
        expect(array.length).toBe(0);
    }

    async validateNonEmptyArray(response) {
        const array = await response.json();
        expect(Array.isArray(array)).toBeTruthy();
        expect(array.length).toBeGreaterThan(0);
    }

    async validateApiSchema(schema, response) {
        try {
            const responseBody = await response.json();
            const ajv = new Ajv();
            addFormats(ajv);
            const validate = ajv.compile(schema);
            const isValid = validate(responseBody);
            if (!isValid) {
                loggers.error(`error while validating ${JSON.stringify(validate.errors)}`);
            }
            expect(isValid).toBe(true);
        } catch (error) {
            logger.error(`error while validating schema: ${error.message}`);
            throw error;
        }
    }
}