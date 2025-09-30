import React, { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTransactions } from '../redux/slices/transactionSlice';
import { fetchBudgets, setSelectedMonth, setSelectedYear } from '../redux/slices/budgetSlice';
import { fetchIncomes, calculateMonthlyIncome } from '../redux/slices/incomeSlice';
import { fetchBills, calculateBillStats } from '../redux/slices/billSlice';
import { Doughnut, Line } from 'react-chartjs-2';
import { 
  Chart as ChartJS, 
  ArcElement, 
  Tooltip, 
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title
} from 'chart.js';
import '../CSS/Dashboard.css';

ChartJS.register(
  ArcElement, 
  Tooltip, 
  Legend, 
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title
);

const getRandomColor = () => {
  const letters = '0123456789ABCDEF';
  let color = '#';
  for (let i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
  }
  return color;
};

const Dashboard = () => {
  const dispatch = useDispatch();
  const { transactions } = useSelector(state => state.transactions);
  const { totalIncome } = useSelector(state => state.incomes);
  const { totalAllocated, budgets } = useSelector(state => state.budgets);
  const { bills } = useSelector(state => state.bills);
  
  const [userName, setUserName] = useState('');
  
  const [selectedMonth, setSelectedMonthState] = useState(new Date().getMonth() + 1); 
  const [selectedYear, setSelectedYearState] = useState(new Date().getFullYear());
  
  const [totalExpense, setTotalExpense] = useState(0);
  const [cashInHand, setCashInHand] = useState(0);
  const [transactionCount, setTransactionCount] = useState(0);
  const [categoryData, setCategoryData] = useState({});
  const [monthlyTrendData, setMonthlyTrendData] = useState([]);
  
  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
  
  const monthOptions = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
  ];
  
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth(); 
  const currentDay = new Date().getDate();
  
  const generateYearOptions = () => {
    const years = [];
    for (let i = 10; i > 0; i--) {
      years.push(currentYear - i);
    }
    years.push(currentYear);
    
    if (currentMonth === 0 && currentDay === 1) {
      years.push(currentYear + 1);
    }
    
    return years;
  };
  
  const yearOptions = generateYearOptions();
  
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('billBuddyUser'));
    if (user) {
      setUserName(user.displayName || 'User');
    }
  }, []);
  
  useEffect(() => {
    dispatch(fetchTransactions());
    dispatch(fetchBudgets());
    dispatch(fetchIncomes());
    dispatch(fetchBills()); 
  }, [dispatch]);
  
  const handleMonthChange = (e) => {
    const month = Number(e.target.value);
    setSelectedMonthState(month);
    dispatch(setSelectedMonth(month));
    dispatch(calculateMonthlyIncome({ month, year: selectedYear }));
    dispatch(calculateBillStats({ month, year: selectedYear }));
  };
  
  const handleYearChange = (e) => {
    const year = Number(e.target.value);
    setSelectedYearState(year);
    dispatch(setSelectedYear(year));
    dispatch(calculateMonthlyIncome({ month: selectedMonth, year }));
    dispatch(calculateBillStats({ month: selectedMonth, year }));
  };
  
  useEffect(() => {
    const getMonthlyData = () => {
      const monthlyData = Array(12).fill(0);
      
      transactions.forEach(transaction => {
        if (transaction.date) {
          const transDate = new Date(transaction.date);
          const transYear = transDate.getFullYear();
          const transMonth = transDate.getMonth(); 
          
          if (transYear === selectedYear) {
            monthlyData[transMonth] += Number(transaction.amount) || 0;
          }
        }
      });
      
      return monthlyData;
    };
    
    setMonthlyTrendData(getMonthlyData());
  }, [transactions, selectedYear]);
  
  useEffect(() => {
    const monthYearString = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
    
    const filteredTransactions = transactions.filter(transaction => {
      if (!transaction.date) return false;
      return transaction.date.startsWith(monthYearString);
    });
    
    let expense = 0;
    let categories = {};
    
    filteredTransactions.forEach(transaction => {
      expense += Number(transaction.amount) || 0;
      
      const category = transaction.category || 'Uncategorized';
      if (!categories[category]) {
        categories[category] = {
          total: 0,
          color: getRandomColor()
        };
      }
      
      categories[category].total += Number(transaction.amount) || 0;
    });
    
    setTotalExpense(expense);
    setCashInHand(totalIncome - expense);
    setTransactionCount(filteredTransactions.length);
    setCategoryData(categories);
    
  }, [transactions, selectedMonth, selectedYear, totalIncome]);
  
  useEffect(() => {
    dispatch(calculateBillStats({ month: selectedMonth, year: selectedYear }));
  }, [dispatch, bills, selectedMonth, selectedYear]);
  
  const categoryChartData = useMemo(() => {
    const labels = Object.keys(categoryData);
    const data = labels.map(label => categoryData[label].total);
    const backgroundColor = labels.map(label => categoryData[label].color);
    
    return {
      labels,
      datasets: [
        {
          data,
          backgroundColor,
          borderWidth: 1,
          hoverOffset: 15
        }
      ]
    };
  }, [categoryData]);
  
  const incomeChartData = useMemo(() => {
    return {
      labels: ['Spent', 'Saved'],
      datasets: [
        {
          data: [totalExpense, cashInHand > 0 ? cashInHand : 0],
          backgroundColor: ['#FF6384', '#4BC0C0'],
          borderWidth: 1,
          hoverOffset: 15
        }
      ]
    };
  }, [totalExpense, cashInHand]);
  
  const billChartData = useMemo(() => {
    const monthYearString = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
    const filteredBills = bills.filter(bill => 
      bill.dueDate && bill.dueDate.startsWith(monthYearString)
    );
    
    const paidAmount = filteredBills
      .filter(bill => bill.isPaid)
      .reduce((sum, bill) => sum + Number(bill.userAmount || 0), 0);
      
    const pendingAmount = filteredBills
      .filter(bill => !bill.isPaid)
      .reduce((sum, bill) => sum + Number(bill.userAmount || 0), 0);
    
    return {
      labels: ['Paid', 'Pending'],
      datasets: [{
        data: [paidAmount, pendingAmount],
        backgroundColor: ['#38A169', '#E53E3E'],
        borderWidth: 1,
        hoverOffset: 15
      }]
    };
  }, [bills, selectedMonth, selectedYear]);
  
  const monthlyTrendChartData = useMemo(() => {
    return {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      datasets: [
        {
          label: 'Monthly Expenses',
          data: monthlyTrendData,
          borderColor: '#3b8af2',
          backgroundColor: 'rgba(59, 138, 242, 0.2)',
          tension: 0.3,
          fill: true
        }
      ]
    };
  }, [monthlyTrendData]);
  
  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#333',
          padding: 10,
          font: {
            size: 12
          }
        }
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            let label = context.label || '';
            if (label) {
              label += ': ';
            }
            label += '₹' + context.parsed.toLocaleString();
            return label;
          }
        }
      }
    },
    cutout: '60%'
  };
  
  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function(value) {
            return '₹' + value.toLocaleString();
          }
        }
      }
    },
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            let label = context.dataset.label || '';
            if (label) {
              label += ': ';
            }
            label += '₹' + context.parsed.y.toLocaleString();
            return label;
          }
        }
      }
    }
  };
  
  const getMostExpensiveCategory = () => {
    let maxAmount = 0;
    let category = 'None';
    
    Object.keys(categoryData).forEach(cat => {
      if (categoryData[cat].total > maxAmount) {
        maxAmount = categoryData[cat].total;
        category = cat;
      }
    });
    
    return { category, amount: maxAmount };
  };
  
  const topCategory = getMostExpensiveCategory();
  
  return (
    <div className="dashboard-page">
      <div className="welcome-header">
        <div className="welcome-text">
          <h1>Welcome to BillBuddy</h1>
          <h2>Hello, {userName}!</h2>
        </div>
        <div className="current-date">
          {formattedDate}
        </div>
      </div>
      
      <div className="period-selector">
        <select 
          value={selectedMonth}
          onChange={handleMonthChange}
          className="month-select"
        >
          {monthOptions.map(month => (
            <option key={month.value} value={month.value}>
              {month.label}
            </option>
          ))}
        </select>
        
        <select 
          value={selectedYear}
          onChange={handleYearChange}
          className="year-select"
        >
          {yearOptions.map(year => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </div>
      
      <div className="stats-cards">
        <div className="stat-card income-card">
          <div className="card-content">
            <div className="stat-info">
              <h3>₹ {totalIncome.toLocaleString()}</h3>
              <p>Income</p>
            </div>
            <div className="stat-icon">
              <i className="fas fa-coins"></i>
            </div>
          </div>
        </div>
        
        <div className="stat-card expense-card">
          <div className="card-content">
            <div className="stat-info">
              <h3>₹ {totalExpense.toLocaleString()}</h3>
              <p>Expense</p>
            </div>
            <div className="stat-icon">
              <i className="fas fa-file-invoice-dollar"></i>
            </div>
          </div>
        </div>
        
        <div className="stat-card balance-card">
          <div className="card-content">
            <div className="stat-info">
              <h3>₹ {cashInHand.toLocaleString()}</h3>
              <p>Cash in hand</p>
            </div>
            <div className="stat-icon">
              <i className="fas fa-hand-holding-usd"></i>
            </div>
          </div>
        </div>
        
        <div className="stat-card count-card">
          <div className="card-content">
            <div className="stat-info">
              <h3>{transactionCount}</h3>
              <p>No of transactions</p>
            </div>
            <div className="stat-icon">
              <i className="fas fa-receipt"></i>
            </div>
          </div>
        </div>
      </div>
      
      <div className="charts-container">
        <div className="chart-card">
          <h3>Expense by Category</h3>
          <div className="chart-wrapper">
            {Object.keys(categoryData).length > 0 ? (
              <Doughnut data={categoryChartData} options={doughnutOptions} />
            ) : (
              <div className="no-data-message">
                <p>No expense data available for this period</p>
              </div>
            )}
          </div>
          {Object.keys(categoryData).length > 0 && (
            <div className="chart-insights">
              <div className="insight-item">
                <span className="insight-label">Top Category:</span>
                <span className="insight-value">{topCategory.category}</span>
              </div>
              <div className="insight-item">
                <span className="insight-label">Amount:</span>
                <span className="insight-value">₹{topCategory.amount.toLocaleString()}</span>
              </div>
            </div>
          )}
        </div>
        
        <div className="chart-card">
          <div className="chart-header">
            <h3>Budget: ₹{totalIncome.toLocaleString()}</h3>
          </div>
          <div className="chart-wrapper">
            {totalIncome > 0 ? (
              <Doughnut data={incomeChartData} options={doughnutOptions} />
            ) : (
              <div className="no-data-message">
                <p>No income data available for this period</p>
              </div>
            )}
          </div>
          {totalIncome > 0 && (
            <div className="chart-insights">
              <div className="insight-item">
                <span className="insight-label">Remaining:</span>
                <span className="insight-value">₹{cashInHand.toLocaleString()}</span>
              </div>
            </div>
          )}
        </div>
      </div>
      
      <div className="charts-container">
        <div className="chart-card">
          <h3>Bills Status</h3>
          <div className="chart-wrapper">
            {billChartData.datasets[0].data.some(value => value > 0) ? (
              <Doughnut data={billChartData} options={doughnutOptions} />
            ) : (
              <div className="no-data-message">
                <p>No bills data available for this period</p>
              </div>
            )}
          </div>
          {billChartData.datasets[0].data.some(value => value > 0) && (
            <div className="chart-insights">
              <div className="insight-item">
                <span className="insight-label">Total Bills:</span>
                <span className="insight-value">₹{(billChartData.datasets[0].data[0] + billChartData.datasets[0].data[1]).toLocaleString()}</span>
              </div>
              <div className="insight-item">
                <span className="insight-label">Pending:</span>
                <span className="insight-value">₹{billChartData.datasets[0].data[1].toLocaleString()}</span>
              </div>
            </div>
          )}
        </div>
        
        <div className="chart-card">
          <h3>Monthly Expense Trends for {selectedYear}</h3>
          <div className="chart-wrapper trend-chart">
            <Line data={monthlyTrendChartData} options={lineOptions} />
          </div>
        </div>
      </div>
      
    </div>
  );
};

export default Dashboard;