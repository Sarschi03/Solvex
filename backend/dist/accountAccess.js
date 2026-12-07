export const accountTables = { customer: 'customers', employee: 'employees', manager: 'managers', administrator: 'administrators' };
export const accountColumns = { customer: 'customer_id', employee: 'employee_id', manager: 'manager_id', administrator: 'administrator_id' };
export async function canSignIn(pool, role, id) {
    return !!(await pool.query(`SELECT id FROM account_registry WHERE ${accountColumns[role]}=$1 AND enabled AND active_role=$2`, [id, role])).rowCount;
}
