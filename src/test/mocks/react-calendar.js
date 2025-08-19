// Mock for react-calendar component
const Calendar = ({ onChange, value, ...props }) => {
  return {
    type: 'div',
    props: {
      'data-testid': 'mock-calendar',
      onClick: () => onChange && onChange(new Date()),
      ...props
    },
    children: 'Mock Calendar Component'
  };
};

module.exports = Calendar;
module.exports.default = Calendar;