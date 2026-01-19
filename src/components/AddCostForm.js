import React, { useState } from 'react';
import { TextField, Button, MenuItem, Box, Alert } from '@mui/material';
import { idb } from '../idb';

const AddCostForm = () => {
    const [cost, setCost] = useState({
        sum: '',
        currency: 'USD',
        category: 'FOOD',
        description: ''
    });

    const [status, setStatus] = useState(null);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setCost({ ...cost, [name]: value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await idb.addCost(cost);
            setStatus({ type: 'success', msg: 'Cost added successfully!' });
            setCost({ sum: '', currency: 'USD', category: 'FOOD', description: '' });
        } catch (error) {
            setStatus({ type: 'error', msg: 'Failed to add cost.' });
        }
    };

    return (
        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
                label="Sum"
                name="sum"
                type="number"
                value={cost.sum}
                onChange={handleChange}
                required
                fullWidth
            />

            <TextField
                select
                label="Currency"
                name="currency"
                value={cost.currency}
                onChange={handleChange}
                fullWidth
            >
                {['USD', 'ILS', 'GBP', 'EURO'].map((curr) => (
                    <MenuItem key={curr} value={curr}>{curr}</MenuItem>
                ))}
            </TextField>

            <TextField
                select
                label="Category"
                name="category"
                value={cost.category}
                onChange={handleChange}
                fullWidth
            >
                {['FOOD', 'HEALTH', 'HOUSING', 'SPORT', 'EDUCATION', 'TRANSPORTATION'].map((cat) => (
                    <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                ))}
            </TextField>

            <TextField
                label="Description"
                name="description"
                value={cost.description}
                onChange={handleChange}
                multiline
                rows={2}
                fullWidth
            />

            <Button type="submit" variant="contained" color="primary" size="large">
                Add Cost
            </Button>

            {status && <Alert severity={status.type}>{status.msg}</Alert>}
        </Box>
    );
};

export default AddCostForm;