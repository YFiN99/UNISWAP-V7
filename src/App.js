import React, { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { 
  ROUTER_ADDRESS, WETH_ADDRESS, RB_ADDRESS, 
  ERC20_ABI, ROUTER_ABI 
} from './constants';

// ABI Minimal untuk BatchGM agar dApp bisa memanggil fungsi pushGM
const BATCH_GM_ABI = [
  "function pushGM(string memory _text, uint256 _count) public"
];
const BATCH_GM_ADDRESS = "0xB3eA76fF53AfBACAf3B22C689e1aD6100b690E21";

function App() {
  const [account, setAccount] = useState("");
  const [activeTab, setActiveTab] = useState("swap");
  const [amountIn, setAmountIn] = useState("");
  const [amountOut, setAmountOut] = useState("0");
  const [isEthToRb, setIsEthToRb] = useState(true);
  const [status, setStatus] = useState("Idle");
  const [ethBalance, setEthBalance] = useState("0.0");
  const [rbBalance, setRbBalance] = useState("0.0");
  const [isEstimating, setIsEstimating] = useState(false);
  
  // State khusus untuk fitur GM
  const [gmCount, setGmCount] = useState("100");

  const connectWallet = async () => {
    try {
      if (window.ethereum) {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setAccount(accounts[0]);
        setStatus("Wallet Connected");
      }
    } catch (e) { console.error(e); }
  };

  const fetchBalances = useCallback(async (address) => {
    if (!address || !window.ethereum) return;
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const ethBal = await provider.getBalance(address);
      setEthBalance(parseFloat(ethers.formatEther(ethBal)).toFixed(4));
      const rbToken = new ethers.Contract(RB_ADDRESS, ERC20_ABI, provider);
      const rbBal = await rbToken.balanceOf(address);
      setRbBalance(parseFloat(ethers.formatUnits(rbBal, 18)).toFixed(2));
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => {
    if (account) fetchBalances(account);
  }, [account, fetchBalances]);

  const estimateOutput = useCallback(async (val) => {
    if (!val || val <= 0 || isNaN(val)) { setAmountOut("0"); return; }
    try {
      setIsEstimating(true);
      const provider = new ethers.BrowserProvider(window.ethereum);
      const router = new ethers.Contract(ROUTER_ADDRESS, ROUTER_ABI, provider);
      const path = isEthToRb ? [WETH_ADDRESS, RB_ADDRESS] : [RB_ADDRESS, WETH_ADDRESS];
      const amounts = await router.getAmountsOut(ethers.parseEther(val), path);
      setAmountOut(parseFloat(ethers.formatEther(amounts[1])).toFixed(6));
    } catch (e) { setAmountOut("0.00"); } finally { setIsEstimating(false); }
  }, [isEthToRb]);

  useEffect(() => {
    const timer = setTimeout(() => estimateOutput(amountIn), 500);
    return () => clearTimeout(timer);
  }, [amountIn, estimateOutput]);

  const handleGM = async () => {
    if (!account) return connectWallet();
    if (!gmCount || gmCount <= 0) return setStatus("Enter GM Count");

    try {
      setStatus("Preparing GM...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const gmContract = new ethers.Contract(BATCH_GM_ADDRESS, BATCH_GM_ABI, signer);

      setStatus("Sending Batch GM...");
      const tx = await gmContract.pushGM("GM dari dApp Robinhood!", gmCount, {
        gasLimit: 2000000 
      });

      setStatus("Confirming GM...");
      await tx.wait();
      setStatus("100 GM Sent! 🚀");
      fetchBalances(account);
    } catch (e) {
      console.error(e);
      setStatus("GM Failed: " + (e.reason || "Error"));
    }
  };

  const handleSwap = async () => {
    if (!account) return connectWallet();
    try {
      setStatus("Swapping...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const router = new ethers.Contract(ROUTER_ADDRESS, ROUTER_ABI, signer);
      const val = ethers.parseEther(amountIn);
      const deadline = Math.floor(Date.now() / 1000) + 600;

      let tx;
      if (isEthToRb) {
        tx = await router.swapExactETHForTokens(0, [WETH_ADDRESS, RB_ADDRESS], account, deadline, { value: val, gasLimit: 800000 });
      } else {
        const rbToken = new ethers.Contract(RB_ADDRESS, ERC20_ABI, signer);
        const allowance = await rbToken.allowance(account, ROUTER_ADDRESS);
        if (allowance < val) {
          const app = await rbToken.approve(ROUTER_ADDRESS, val);
          await app.wait();
        }
        tx = await router.swapExactTokensForETH(val, 0, [RB_ADDRESS, WETH_ADDRESS], account, deadline, { gasLimit: 800000 });
      }
      await tx.wait();
      setStatus("Swap Success! 🎉");
      fetchBalances(account);
      setAmountIn("");
    } catch (e) { console.error(e); setStatus("Swap Failed"); }
  };

  return (
    <div className="min-h-screen bg-[#FFF0F5] flex flex-col items-center py-10 font-sans">
      <nav className="w-full max-w-lg flex justify-between items-center mb-6 px-4">
        {/* NAMA APP: UNISWAP V7 */}
        <div className="flex flex-col">
          <h1 className="text-xl font-black text-pink-600 tracking-tighter">UNISWAP V7</h1>
          <span className="text-[10px] font-bold text-gray-400 -mt-1 uppercase">Robinhood Edition</span>
        </div>

        <div className="flex gap-4 font-bold text-gray-500 text-sm uppercase tracking-widest">
          <span onClick={() => setActiveTab('swap')} className={`cursor-pointer ${activeTab === 'swap' ? 'text-black border-b-2 border-black' : ''}`}>Swap</span>
          <span onClick={() => setActiveTab('gm')} className={`cursor-pointer ${activeTab === 'gm' ? 'text-black border-b-2 border-black' : ''}`}>GM</span>
        </div>
        <button onClick={connectWallet} className="bg-pink-100 text-pink-600 px-5 py-2 rounded-2xl font-bold text-sm">
          {account ? `${account.slice(0,6)}...` : "Connect"}
        </button>
      </nav>

      <div className="bg-white p-6 rounded-[32px] shadow-2xl border border-pink-100 w-[420px]">
        {activeTab === 'swap' ? (
          <div>
            <h2 className="font-bold mb-4">Swap</h2>
            <div className="bg-gray-50 p-4 rounded-3xl border mb-2">
              <input type="number" className="bg-transparent text-3xl outline-none w-full" value={amountIn} onChange={(e)=>setAmountIn(e.target.value)} placeholder="0" />
              <div className="flex justify-between text-xs mt-2 text-gray-400">
                <span>Bal: {isEthToRb ? ethBalance : rbBalance}</span>
                <TokenBadge symbol={isEthToRb ? "ETH" : "RB"} isNative={isEthToRb} />
              </div>
            </div>
            <button onClick={()=>setIsEthToRb(!isEthToRb)} className="w-full text-center my-2 text-gray-300">↓</button>
            <div className="bg-gray-50 p-4 rounded-3xl border mb-4">
              <input readOnly className="bg-transparent text-3xl outline-none w-full text-gray-500" value={isEstimating ? "..." : amountOut} />
              <div className="flex justify-between text-xs mt-2 text-gray-400">
                <span>Bal: {isEthToRb ? rbBalance : ethBalance}</span>
                <TokenBadge symbol={isEthToRb ? "RB" : "ETH"} isNative={!isEthToRb} />
              </div>
            </div>
            <button onClick={handleSwap} className="w-full py-4 rounded-3xl font-bold bg-pink-500 text-white shadow-lg active:scale-95 transition-all">Swap</button>
          </div>
        ) : (
          <div>
            <h2 className="font-bold mb-4">Daily GM Batch</h2>
            <p className="text-xs text-gray-400 mb-4">Kirim 100 log GM sekaligus dalam satu transaksi untuk aktivitas harian.</p>
            
            <div className="bg-gray-50 p-4 rounded-3xl border mb-6">
              <div className="flex justify-between items-center">
                <div>
                  <label className="text-[10px] uppercase text-gray-400 font-bold">Jumlah GM</label>
                  <input type="number" className="bg-transparent text-2xl outline-none w-full" value={gmCount} onChange={(e)=>setGmCount(e.target.value)} />
                </div>
                <div className="bg-pink-100 text-pink-500 rounded-full px-4 py-1 text-xs font-bold">MAX 100</div>
              </div>
            </div>

            <button onClick={handleGM} className="w-full py-4 rounded-3xl font-bold bg-gradient-to-r from-pink-500 to-orange-400 text-white shadow-lg active:scale-95 transition-all">
              Send {gmCount} GM!
            </button>
            
            <div className="mt-4 p-3 bg-blue-50 rounded-2xl text-[10px] text-blue-600 leading-relaxed text-center">
              Fasilitas ini membantu kamu melakukan interaksi harian di Robinhood Testnet secara efisien.
            </div>
          </div>
        )}
      </div>
      <div className="mt-6 text-xs font-bold text-pink-500 bg-white px-4 py-2 rounded-full shadow-sm border border-pink-50 uppercase tracking-widest">{status}</div>
    </div>
  );
}

const TokenBadge = ({ symbol, isNative }) => (
  <div className="flex items-center bg-white border border-gray-100 rounded-full px-3 py-1.5 gap-2 shadow-md min-w-[110px]">
    <div className={`w-6 h-6 rounded-full ${isNative ? 'bg-blue-500' : 'bg-green-500'}`}></div>
    <span className="font-black text-sm text-gray-700 uppercase">{symbol}</span>
  </div>
);

export default App;