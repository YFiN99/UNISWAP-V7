export const ROUTER_ADDRESS = "0xcA9AD311a3cDC759247D35a82195F5A2bfd958b0";
export const FACTORY_ADDRESS = "0x83567440011F6E88e884a546B5990C16ad4391b5";
export const WETH_ADDRESS = "0x7943e237c7F95DA44E0301572D358911207852Fa";
export const RB_ADDRESS = "0x3cfe8578274B771e66972caed2BC06aA67C40a81";
export const PAIR_ADDRESS = "0x33D54818bAbB663B622C100dBfA3F9901c68e355";

export const ERC20_ABI = [
  "function approve(address spender, uint256 amount) public returns (bool)",
  "function balanceOf(address account) public view returns (uint256)",
  "function transfer(address to, uint256 amount) public returns (bool)",
  "function allowance(address owner, address spender) public view returns (uint256)",
  "event Approval(address indexed owner, address indexed spender, uint256 value)"
];

export const ROUTER_ABI = [
  // FIXED: Hanya 4 parameter sesuai kontrak Solidity-mu
  "function addLiquidityETH(address token, uint amountTokenDesired, address to, uint deadline) external payable returns (uint amountToken, uint amountETH, uint liquidity)",
  "function swapExactTokensForTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)",
  "function swapExactETHForTokens(uint amountOutMin, address[] calldata path, address to, uint deadline) external payable returns (uint[] memory amounts)",
  "function swapExactTokensForETH(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)",
  "function getAmountsOut(uint amountIn, address[] calldata path) public view returns (uint[] memory amounts)"
];

export const PAIR_ABI = [
  "function getReserves() public view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)",
  "function sync() external"
];