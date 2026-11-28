export function validate(schema) {
  return async (req, res, next) => {
    try {
      if (schema.body) {
        req.body = await schema.body.parseAsync(req.body);
      }
      if (schema.query) {
        req.query = await schema.query.parseAsync(req.query);
      }
      if (schema.params) {
        req.params = await schema.params.parseAsync(req.params);
      }
      if (!schema.body && !schema.query && !schema.params && typeof schema.parseAsync === "function") {
        req.body = await schema.parseAsync(req.body);
      }
      next();
    } catch (error) {
      if (error.name === "ZodError") {
        const issue = error.issues?.[0];
        const formattedErrors = error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        }));
        return res.status(400).json({
          error: issue?.message || "Invalid input data.",
          details: formattedErrors,
        });
      }
      return res.status(400).json({ error: "Validation error." });
    }
  };
}

export default validate;
